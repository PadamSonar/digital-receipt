"""Generate a realistic receipt-like JPEG image with text/edges for OCR testing."""
import base64
from PIL import Image, ImageDraw, ImageFont
from io import BytesIO


def make_receipt_image_b64() -> str:
    W, H = 480, 720
    img = Image.new("RGB", (W, H), color=(252, 252, 250))
    d = ImageDraw.Draw(img)

    try:
        font_big = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 26)
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 18)
        font_sm = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 15)
    except Exception:
        font_big = ImageFont.load_default()
        font = ImageFont.load_default()
        font_sm = ImageFont.load_default()

    d.rectangle([0, 0, W, 70], fill=(20, 20, 20))
    d.text((30, 22), "STARBUCKS COFFEE", fill=(255, 255, 255), font=font_big)
    d.text((30, 90), "Indiranagar, Bangalore", fill=(40, 40, 40), font=font_sm)
    d.text((30, 112), "GSTIN: 29ABCDE1234F1Z5", fill=(40, 40, 40), font=font_sm)
    d.text((30, 134), "Date: 2026-01-15   Time: 10:32", fill=(40, 40, 40), font=font_sm)
    d.line([(20, 170), (W - 20, 170)], fill=(120, 120, 120), width=2)

    items = [
        ("Cappuccino (Grande)", "220.00"),
        ("Blueberry Muffin",    "180.00"),
        ("Sandwich - Veg",      "260.00"),
        ("Bottled Water",        "40.00"),
    ]
    y = 190
    for name, price in items:
        d.text((30, y), name, fill=(20, 20, 20), font=font)
        d.text((W - 110, y), f"INR {price}", fill=(20, 20, 20), font=font)
        y += 36

    d.line([(20, y + 6), (W - 20, y + 6)], fill=(120, 120, 120), width=2)
    d.text((30, y + 20), "Subtotal", fill=(20, 20, 20), font=font)
    d.text((W - 130, y + 20), "INR 700.00", fill=(20, 20, 20), font=font)
    d.text((30, y + 50), "CGST 2.5%", fill=(20, 20, 20), font=font)
    d.text((W - 130, y + 50), "INR  17.50", fill=(20, 20, 20), font=font)
    d.text((30, y + 80), "SGST 2.5%", fill=(20, 20, 20), font=font)
    d.text((W - 130, y + 80), "INR  17.50", fill=(20, 20, 20), font=font)
    d.line([(20, y + 115), (W - 20, y + 115)], fill=(120, 120, 120), width=2)
    d.text((30, y + 130), "TOTAL", fill=(0, 0, 0), font=font_big)
    d.text((W - 170, y + 132), "INR 735.00", fill=(0, 0, 0), font=font_big)

    d.text((30, y + 180), "Payment: UPI - PhonePe", fill=(40, 40, 40), font=font_sm)
    d.text((30, y + 200), "Thank You! Visit Again.", fill=(40, 40, 40), font=font_sm)

    buf = BytesIO()
    img.save(buf, format="JPEG", quality=85)
    return base64.b64encode(buf.getvalue()).decode("ascii")


if __name__ == "__main__":
    b = make_receipt_image_b64()
    print(len(b), b[:60])
