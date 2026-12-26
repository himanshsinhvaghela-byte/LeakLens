"""Creates a made-up six month statement for demos. No real person's data."""
import csv
import random
from datetime import date, timedelta
from pathlib import Path

random.seed(7)
rows = []


def add(d, text, debit=0, credit=0):
    rows.append((d, text, debit, credit))


for i, month in enumerate(range(7, 13)):
    d = lambda day: date(2026, month, day)
    add(d(1), "NEFT CR/SALARY/EXAMPLE TECH PVT LTD", credit=42000)
    add(d(3), "UPI/DR/HOUSE RENT/landlord@okaxis", 11000)
    add(d(5), "ACH/SIP MUTUAL FUND/000812", 2000)
    add(d(7), "UPI/NETFLIX/netflix@icici/AutoPay", 199 if month < 10 else 249)
    add(d(9), "UPI/SPOTIFY/spotify@axis/AutoPay", 139)
    add(d(12), "POS ECOM/CULT FIT/CARD 4411", 1499)
    add(d(15), "UPI/GOOGLE ONE STORAGE/AutoPay", 130)
    add(d(18), "POS ECOM/ADOBE/CARD 4411", 797)
    add(d(20), "BIL/ELECTRICITY BOARD", random.randint(900, 1400))
    add(d(22), "UPI/AIRTEL POSTPAID", 599)
    add(d(25), "ATM CASH WITHDRAWAL", 2000)
    for _ in range(9):
        shop, low, high = random.choice([("SWIGGY", 180, 520), ("ZOMATO", 200, 600), ("UBER", 90, 350),
                                         ("BLINKIT GROCERY", 150, 700), ("AMAZON", 250, 1500), ("APOLLO PHARMACY", 100, 450)])
        add(d(random.randint(2, 27)), f"UPI/DR/{random.randint(10**8, 10**9)}/{shop}", random.randint(low, high))
    if month in (7, 10):
        add(d(28), "SMS ALERT CHARGES QTR", 17.70)
    if month in (8, 11):
        add(d(28), "MIN BAL CHARGES INCL GST", 354)
add(date(2026, 9, 2), "DEBIT CARD ANNUAL FEE INCL GST", 236)
add(date(2026, 11, 14), "POS ECOM/MYNTRA/CARD 4411", 1899)
add(date(2026, 11, 14), "POS ECOM/MYNTRA/CARD 4411", 1899)

with open(Path(__file__).parent / "sample_statement.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["Example Bank - made-up statement for demonstration"])
    w.writerow(["Date", "Narration", "Withdrawal Amt", "Deposit Amt"])
    for d, text, debit, credit in sorted(rows, key=lambda r: r[0]):
        if d <= date(2026, 12, 22):
            w.writerow([d.strftime("%d/%m/%Y"), text, debit or "", credit or ""])
