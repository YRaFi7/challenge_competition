import re
import sys

with open(r'f:\Final\Challenge_P\src\app\admin\page.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

print("Original length:", len(content))
