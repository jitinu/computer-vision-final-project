"""Daniel's house / window / door detector, wrapped as a function.

The detection logic below is the original Colab code. The only changes are:
- it takes a PIL image instead of calling files.upload()
- transparent pixels are flattened onto white (drawings from the website are PNGs)
- it returns a dict instead of printing, with boxes normalized to 0..1
"""

from math import hypot

import numpy as np
from PIL import Image, ImageOps
from skimage import color, measure, transform
from skimage.feature import canny
from skimage.transform import probabilistic_hough_line

SIZE = 256


def load_image(pil_image: Image.Image) -> np.ndarray:
    image = ImageOps.exif_transpose(pil_image)
    if image.mode in ("RGBA", "LA", "P"):
        image = image.convert("RGBA")
        background = Image.new("RGBA", image.size, (255, 255, 255, 255))
        image = Image.alpha_composite(background, image).convert("RGB")
    return np.array(image)


def detect(pil_image: Image.Image) -> dict:
    image = load_image(pil_image)

    if image.ndim == 3:
        gray = color.rgb2gray(image[:, :, :3])
    else:
        gray = image.astype(float) / 255

    gray = transform.resize(gray, (SIZE, SIZE))

    edges = canny(gray, sigma=1)

    lines = []
    for seed in [1, 2, 3]:
        found = probabilistic_hough_line(edges, threshold=10, line_length=35, line_gap=20, rng=seed)
        lines.extend(found)

    walls = []
    roofs = []

    for a, b in lines:
        dx = b[0] - a[0]
        dy = b[1] - a[1]

        if abs(dx) < 12 and abs(dy) > 45:
            if a[1] < b[1]:
                walls.append((a, b))
            else:
                walls.append((b, a))

        elif abs(dx) > 25 and 0.27 < abs(dy / dx) < 2.5:
            roofs.append((a, b))

    house = False
    left = right = None

    for left in walls:
        for right in walls:
            lt = left[0]
            rt = right[0]

            if not (50 < rt[0] - lt[0] < 210 and abs(lt[1] - rt[1]) < 30):
                continue

            for roof1 in roofs:
                a, b = roof1

                if hypot(a[0] - lt[0], a[1] - lt[1]) > 25:
                    a, b = b, a

                if hypot(a[0] - lt[0], a[1] - lt[1]) > 25:
                    continue

                if not (lt[0] + 20 < b[0] < rt[0] and b[1] < lt[1] - 15):
                    continue

                for roof2 in roofs:
                    c, d = roof2

                    if hypot(c[0] - rt[0], c[1] - rt[1]) > 25:
                        c, d = d, c

                    if (
                        hypot(c[0] - rt[0], c[1] - rt[1]) < 25
                        and hypot(b[0] - d[0], b[1] - d[1]) < 35
                        and d[1] < rt[1] - 15
                    ):
                        house = True
                        break

                if house:
                    break
            if house:
                break
        if house:
            break

    if not house:
        return {
            "is_house": False,
            "windows": 0,
            "doors": 0,
            "boxes": [],
            "message": "Doesn't look like a house",
        }

    # Extra output only: keep the matched roof lines, because a and b are reused by the loops below.
    roof_peak_y = min(b[1], d[1])

    # remember that this only if it detects a house
    windows = []
    doors = []
    door_tops = []

    house_left = (left[0][0] + left[1][0]) / 2
    house_right = (right[0][0] + right[1][0]) / 2
    house_top = min(b[1], d[1]) - 8
    house_bottom = max(left[1][1], right[1][1])

    for wall in walls:
        x = (wall[0][0] + wall[1][0]) / 2

        if abs(x - house_left) < 15 or abs(x - house_right) < 15:
            house_bottom = max(house_bottom, wall[1][1])

    # find how high the roof is at each x pos
    peak_x = (b[0] + d[0]) / 2

    def roof_height(x):
        if x < peak_x:
            p, q = a, b
        else:
            p, q = c, d

        if p[0] == q[0]:
            return min(p[1], q[1])

        return p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])

    ink = gray < 0.5
    labeled = measure.label(ink)

    for region in measure.regionprops(labeled):
        top, x1, bottom, x2 = region.bbox
        width = x2 - x1
        height = bottom - top

        if not (15 <= width <= 70 and 15 <= height <= 70):
            continue
        if not (0.6 < width / height < 1.8):
            continue
        if not (house_left + 3 < x1 and x2 < house_right - 3 and top > house_top + 3 and bottom < house_bottom - 3):
            continue

        if top < max(roof_height(x1), roof_height(x2)) + 3:
            continue

        crop = ink[top:bottom, x1:x2]
        top_edge = np.mean(np.any(crop[:7, :], axis=0))
        bottom_edge = np.mean(np.any(crop[-7:, :], axis=0))
        left_edge = np.mean(np.any(crop[:, :7], axis=1))
        right_edge = np.mean(np.any(crop[:, -7:], axis=1))

        if min(top_edge, bottom_edge, left_edge, right_edge) < 0.7:
            continue

        divider = False

        for y in range(int(height * 0.3), int(height * 0.7)):
            if np.mean(crop[y, 3:-3]) > 0.7:
                divider = True
                break

        if divider:
            windows.append(region.bbox)

    details = probabilistic_hough_line(edges, threshold=8, line_length=12, line_gap=15, rng=0)

    horizontal = []

    for a, b in details:
        dx = b[0] - a[0]
        dy = b[1] - a[1]

        if abs(dy) < 8 and abs(dx) > 12:
            if a[0] > b[0]:
                a, b = b, a
            horizontal.append((a, b))

    for a, b in horizontal:
        x1 = a[0]
        x2 = b[0]
        ytop = (a[1] + b[1]) / 2

        if not (18 < x2 - x1 < 70):
            continue

        if not (house_left + 6 < x1 < x2 < house_right - 6):
            continue

        if not (max(left[0][1], right[0][1]) + 12 < ytop < house_bottom - 40):
            continue

        if house_bottom - ytop < 1.2 * (x2 - x1):
            continue

        top = int(ytop) + 4
        bottom = min(256, int(house_bottom) - 3)

        if bottom <= top:
            continue

        side1 = np.mean(np.any(ink[top:bottom, max(0, x1 - 5) : min(256, x1 + 6)], axis=1))
        side2 = np.mean(np.any(ink[top:bottom, max(0, x2 - 5) : min(256, x2 + 6)], axis=1))

        if side1 < 0.55 or side2 < 0.55:
            continue

        near1 = np.mean(np.any(ink[max(top, bottom - 20) : bottom, max(0, x1 - 5) : min(256, x1 + 6)], axis=1))
        near2 = np.mean(np.any(ink[max(top, bottom - 20) : bottom, max(0, x2 - 5) : min(256, x2 + 6)], axis=1))

        if near1 < 0.55 or near2 < 0.55:
            continue

        already = False

        for old in doors:
            if abs(old[0] - x1) < 12 and abs(old[1] - x2) < 12:
                already = True
                break

        if not already:
            doors.append((x1, x2))
            door_tops.append(ytop)

    def norm(x1, y1, x2, y2):
        return [round(float(v) / SIZE, 4) for v in (x1, y1, x2, y2)]

    boxes = [{"label": "house", "box": norm(house_left, max(house_top, 0), house_right, house_bottom)}]
    # Extra output only (does not affect detection): the roof triangle found above, so the
    # website can match the drawn roof pitch.
    wall_top = min(left[0][1], right[0][1])
    peak_y = max(roof_peak_y, 0)
    boxes.append({"label": "roof", "box": norm(house_left, peak_y, house_right, wall_top)})
    for top, x1, bottom, x2 in windows:
        boxes.append({"label": "window", "box": norm(x1, top, x2, bottom)})
    for (x1, x2), top in zip(doors, door_tops):
        boxes.append({"label": "door", "box": norm(x1, top, x2, house_bottom)})

    return {
        "is_house": True,
        "windows": len(windows),
        "doors": len(doors),
        "boxes": boxes,
        "message": "Looks like a house! :)",
    }
