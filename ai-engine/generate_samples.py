"""
Generates realistic synthetic construction-site material photographs for
sample testing, demo listings, and offline verification of the OpenCV/YOLO
inspection pipeline.
"""

from pathlib import Path
import cv2
import numpy as np


def _add_noise_and_lighting(img: np.ndarray, seed: int, strength: int = 12) -> np.ndarray:
    rng = np.random.default_rng(seed)
    noise = rng.normal(0, strength, img.shape).astype(np.float32)
    h, w = img.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    vignette = 1.0 - 0.18 * (((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    out = np.clip(img.astype(np.float32) * vignette[:, :, None] + noise, 0, 255).astype(np.uint8)
    return out


def _create_yard_canvas(bg_bgr=(216, 220, 224), floor_y: int = 390, floor_bgr=(174, 178, 182)) -> np.ndarray:
    img = np.full((540, 820, 3), bg_bgr, dtype=np.uint8)
    img[floor_y:, :] = floor_bgr
    return img


def make_steel_beams(out_path: Path) -> None:
    img = _create_yard_canvas((205, 210, 215), 340, (165, 168, 172))
    cv2.line(img, (0, 340), (820, 340), (120, 125, 130), 3)
    # Stacked steel I-beams
    for idx, y0 in enumerate([130, 210, 290]):
        x0, x1 = 90 + idx * 12, 730 - idx * 10
        # Top & bottom flange
        cv2.rectangle(img, (x0, y0), (x1, y0 + 18), (92, 102, 114), -1)
        cv2.rectangle(img, (x0, y0 + 50), (x1, y0 + 68), (82, 92, 104), -1)
        # Web with subtle shadow
        cv2.rectangle(img, (x0 + 6, y0 + 18), (x1 - 6, y0 + 50), (124, 134, 146), -1)
        cv2.line(img, (x0, y0), (x1, y0), (160, 172, 185), 2)
        # Minor surface oxidation spots
        cv2.ellipse(img, (240 + idx * 90, y0 + 34), (26, 8), 6, 0, 360, (68, 98, 145), -1)
        cv2.ellipse(img, (520 - idx * 50, y0 + 10), (18, 5), -4, 0, 360, (62, 92, 140), -1)
    cv2.imwrite(str(out_path), _add_noise_and_lighting(img, 101, 10))


def make_clay_bricks(out_path: Path) -> None:
    img = _create_yard_canvas((218, 222, 226), 420, (172, 175, 178))
    # Wooden pallet base
    cv2.rectangle(img, (110, 415), (710, 445), (92, 138, 176), -1)
    # Stacked terracotta clay bricks
    rng = np.random.default_rng(202)
    start_x, start_y = 130, 110
    bw, bh = 82, 34
    for row in range(9):
        y = start_y + row * (bh + 2)
        offset = (bw // 2) if row % 2 else 0
        for col in range(6):
            x = start_x + col * (bw + 4) + (offset if col < 5 else 0)
            if x + bw > 690:
                continue
            tone = int(rng.integers(-14, 14))
            color = (
                int(np.clip(58 + tone, 35, 95)),
                int(np.clip(84 + tone, 55, 120)),
                int(np.clip(178 + tone, 145, 215)),
            )
            cv2.rectangle(img, (x, y), (x + bw, y + bh), color, -1)
            cv2.rectangle(img, (x, y), (x + bw, y + bh), (45, 62, 115), 1)
    cv2.imwrite(str(out_path), _add_noise_and_lighting(img, 202, 11))


def make_timber_planks(out_path: Path) -> None:
    img = _create_yard_canvas((214, 219, 224), 390, (178, 180, 183))
    rng = np.random.default_rng(303)
    for row in range(5):
        y = 120 + row * 54
        x0, x1 = 95, 725
        tone = int(rng.integers(-10, 12))
        wood = (
            int(np.clip(88 + tone, 60, 130)),
            int(np.clip(148 + tone, 115, 185)),
            int(np.clip(198 + tone, 165, 228)),
        )
        cv2.rectangle(img, (x0, y), (x1, y + 44), wood, -1)
        cv2.rectangle(img, (x0, y), (x1, y + 44), (62, 102, 142), 2)
        # Wood grain striations
        for g in range(5):
            gy = y + 7 + g * 8
            cv2.line(img, (x0 + 10, gy), (x1 - 10, gy), (72, 125, 172), 1)
    # Spacer battens
    for bx in [180, 410, 640]:
        cv2.rectangle(img, (bx, 115), (bx + 18, 392), (70, 112, 150), -1)
    cv2.imwrite(str(out_path), _add_noise_and_lighting(img, 303, 9))


def make_rebar_bundle(out_path: Path) -> None:
    img = _create_yard_canvas((212, 215, 218), 370, (165, 166, 170))
    # Bundle of steel reinforcement rods with light rust patches
    for idx in range(14):
        y = 140 + idx * 16
        color = (76, 84, 96) if idx % 3 else (64, 92, 136)
        cv2.rectangle(img, (85, y), (735, y + 11), color, -1)
        # Ribbed texture ticks
        for rx in range(95, 730, 16):
            cv2.line(img, (rx, y), (rx + 4, y + 11), (125, 132, 140), 1)
    # Steel strapping bands
    for sx in [210, 410, 610]:
        cv2.rectangle(img, (sx, 135), (sx + 10, 368), (45, 52, 62), -1)
    cv2.imwrite(str(out_path), _add_noise_and_lighting(img, 404, 13))


def make_concrete_blocks(out_path: Path) -> None:
    img = _create_yard_canvas((222, 226, 230), 410, (176, 180, 184))
    cv2.rectangle(img, (120, 405), (700, 435), (105, 145, 175), -1)
    for row in range(4):
        y = 125 + row * 70
        for col in range(4):
            x = 135 + col * 138
            cv2.rectangle(img, (x, y), (x + 130, y + 64), (186, 190, 193), -1)
            cv2.rectangle(img, (x, y), (x + 130, y + 64), (132, 136, 140), 2)
            # Hollow core cavities on top face perspective
            cv2.rectangle(img, (x + 20, y + 16), (x + 54, y + 46), (146, 150, 155), -1)
            cv2.rectangle(img, (x + 76, y + 16), (x + 110, y + 46), (146, 150, 155), -1)
    cv2.imwrite(str(out_path), _add_noise_and_lighting(img, 505, 10))


def make_pvc_pipes(out_path: Path) -> None:
    img = _create_yard_canvas((218, 222, 225), 390, (174, 178, 182))
    for row in range(4):
        y = 140 + row * 56
        # PVC schedule-80 blue-grey pipes
        cv2.rectangle(img, (100, y), (720, y + 42), (175, 155, 130), -1)
        cv2.rectangle(img, (100, y + 6), (720, y + 14), (215, 200, 182), -1)
        cv2.rectangle(img, (100, y), (720, y + 42), (112, 98, 84), 2)
        cv2.ellipse(img, (100, y + 21), (10, 21), 0, 0, 360, (92, 82, 72), -1)
    cv2.imwrite(str(out_path), _add_noise_and_lighting(img, 606, 8))


def make_glass_panels(out_path: Path) -> None:
    img = _create_yard_canvas((226, 230, 234), 410, (182, 185, 189))
    # Aluminum A-frame rack with tempered glass sheets
    for idx in range(3):
        offset = idx * 24
        x0, y0, x1, y1 = 150 + offset, 95 + offset // 2, 620 + offset, 395 + offset // 2
        cv2.rectangle(img, (x0, y0), (x1, y1), (216, 202, 172), -1)
        cv2.rectangle(img, (x0, y0), (x1, y1), (115, 125, 135), 4)
        cv2.line(img, (x0 + 30, y0 + 25), (x0 + 130, y1 - 25), (242, 246, 248), 5)
    cv2.imwrite(str(out_path), _add_noise_and_lighting(img, 707, 7))


def main() -> None:
    out_dir = Path(__file__).resolve().parent.parent / "server" / "uploads" / "samples"
    out_dir.mkdir(parents=True, exist_ok=True)
    make_steel_beams(out_dir / "sample-steel-beams.jpg")
    make_clay_bricks(out_dir / "sample-clay-bricks.jpg")
    make_timber_planks(out_dir / "sample-timber-planks.jpg")
    make_rebar_bundle(out_dir / "sample-rebar-bundle.jpg")
    make_concrete_blocks(out_dir / "sample-concrete-blocks.jpg")
    make_pvc_pipes(out_dir / "sample-pvc-pipes.jpg")
    make_glass_panels(out_dir / "sample-glass-panels.jpg")
    print(f"Generated 7 sample material photos in {out_dir}")


if __name__ == "__main__":
    main()
