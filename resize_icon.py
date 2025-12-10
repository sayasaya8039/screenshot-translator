"""
アイコン画像をChrome拡張機能用にリサイズするスクリプト
使用方法: python resize_icon.py 元画像のパス
"""

import sys
from PIL import Image

def resize_icon(source_path):
    sizes = [16, 48, 128]

    img = Image.open(source_path)

    # RGBA形式に変換（透過対応）
    if img.mode != 'RGBA':
        img = img.convert('RGBA')

    for size in sizes:
        resized = img.resize((size, size), Image.LANCZOS)
        output_path = f'icons/icon{size}.png'
        resized.save(output_path, 'PNG')
        print(f'保存: {output_path}')

    print('完了！')

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print('使用方法: python resize_icon.py 元画像のパス')
        print('例: python resize_icon.py my_icon.png')
        sys.exit(1)

    resize_icon(sys.argv[1])
