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
    lines = probabilistic_hough_line(edges, threshold=10, line_length=35, line_gap=20, rng=1)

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

    # remember that this only if it detects a house
    windows = []
    doors = []
    door_tops = []

    house_left = (left[0][0] + left[1][0]) / 2
    house_right = (right[0][0] + right[1][0]) / 2
    house_top = min(left[0][1], right[0][1]) - 35
    house_bottom = max(left[1][1], right[1][1])

    for wall in walls:
        x = (wall[0][0] + wall[1][0]) / 2

        if abs(x - house_left) < 15 or abs(x - house_right) < 15:
            house_bottom = max(house_bottom, wall[1][1])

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

    vertical = []
    horizontal = []
    for a, b in details:
        dx = b[0] - a[0]
        dy = b[1] - a[1]

        if abs(dx) < 8 and abs(dy) > 25:
            if a[1] > b[1]:
                a, b = b, a
            vertical.append((a, b))

        elif abs(dy) < 8 and abs(dx) > 12:
            if a[0] > b[0]:
                a, b = b, a
            horizontal.append((a, b))

    for side1 in vertical:
        for side2 in vertical:
            x1 = (side1[0][0] + side1[1][0]) / 2
            x2 = (side2[0][0] + side2[1][0]) / 2

            if not (15 < x2 - x1 < 75):
                continue

            if not (house_left + 5 < x1 < x2 < house_right - 5):
                continue

            if not (abs(side1[1][1] - house_bottom) < 40 and abs(side2[1][1] - house_bottom) < 40):
                continue

            if abs(side1[0][1] - side2[0][1]) > 13:
                continue

            if not (
                side1[0][1] > max(left[0][1], right[0][1]) + 10
                and side2[0][1] > max(left[0][1], right[0][1]) + 10
            ):
                continue

            connected = False

            for a, b in horizontal:
                if (
                    abs(a[0] - side1[0][0]) < 13
                    and abs(b[0] - side2[0][0]) < 13
                    and abs(a[1] - side1[0][1]) < 12
                    and abs(b[1] - side2[0][1]) < 12
                ):
                    connected = True
                    break

            if connected:
                already = False

                for old in doors:
                    if abs(old[0] - x1) < 12 and abs(old[1] - x2) < 12:
                        already = True
                        break

                if not already:
                    doors.append((x1, x2))
                    door_tops.append(min(side1[0][1], side2[0][1]))

    def norm(x1, y1, x2, y2):
        return [round(float(v) / SIZE, 4) for v in (x1, y1, x2, y2)]

    boxes = [{"label": "house", "box": norm(house_left, max(house_top, 0), house_right, house_bottom)}]
    # Extra output only (does not affect detection): the roof triangle found above, so the
    # website can match the drawn roof pitch. b and d are the two roof lines' peak ends.
    wall_top = min(left[0][1], right[0][1])
    peak_y = max(min(b[1], d[1]), 0)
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
