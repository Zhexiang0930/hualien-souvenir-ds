"""data.py — 全系統共用的產銷資料（所有分頁讀同一份資料，由 /api/data 提供給前端）
情境：花蓮米與咖啡伴手禮產銷（2024/04/03 強震後重建）
      產地：富里、玉里稻米；瑞穗咖啡、舞鶴茶 → 加工 → 伴手禮門市
"""

# 產銷據點（圖的頂點、據點樹的葉節點）。crop：類型／主力產品；harvest：月產值（萬元）
ZONES = [
    {'id': 0, 'name': '花蓮物流中心', 'short': '物流', 'crop': '—', 'harvest': 0, 'x': 120, 'y': 90},
    {'id': 1, 'name': '光復碾米廠', 'short': '碾米', 'crop': '碾米', 'harvest': 42, 'x': 330, 'y': 70},
    {'id': 2, 'name': '瑞穗咖啡園', 'short': '瑞穗', 'crop': '咖啡', 'harvest': 35, 'x': 520, 'y': 150},
    {'id': 3, 'name': '玉里稻田', 'short': '玉里', 'crop': '稻米', 'harvest': 68, 'x': 600, 'y': 330},
    {'id': 4, 'name': '富里稻田', 'short': '富里', 'crop': '稻米', 'harvest': 55, 'x': 470, 'y': 420},
    {'id': 5, 'name': '富里冷藏倉', 'short': '冷藏', 'crop': '倉儲', 'harvest': 18, 'x': 680, 'y': 450},
    {'id': 6, 'name': '舞鶴茶園', 'short': '舞鶴', 'crop': '茶葉', 'harvest': 12, 'x': 420, 'y': 260},
    {'id': 7, 'name': '壽豐烘豆坊', 'short': '烘豆', 'crop': '烘豆', 'harvest': 47, 'x': 200, 'y': 250},
    {'id': 8, 'name': '吉安門市', 'short': '門市', 'crop': '門市', 'harvest': 26, 'x': 60, 'y': 220},
]

# 配送路網（無向、具成本：公里數）
ROADS = [
    {'u': 0, 'v': 1, 'w': 8},
    {'u': 0, 'v': 7, 'w': 5},
    {'u': 0, 'v': 8, 'w': 4},
    {'u': 7, 'v': 8, 'w': 6},
    {'u': 1, 'v': 7, 'w': 9},
    {'u': 1, 'v': 2, 'w': 7},
    {'u': 1, 'v': 6, 'w': 10},
    {'u': 2, 'v': 6, 'w': 3},
    {'u': 2, 'v': 3, 'w': 12},
    {'u': 6, 'v': 3, 'w': 11},
    {'u': 3, 'v': 4, 'w': 6},
    {'u': 3, 'v': 5, 'w': 9},
    {'u': 4, 'v': 5, 'w': 7},
    {'u': 6, 'v': 4, 'w': 14},
    {'u': 7, 'v': 6, 'w': 13},
]

# 商品批次（ADT Product）。weight：整批重量 kg（10 的倍數，方便背包 DP）；size：保存期限（天）；value：整批售價 NT$
PRODUCTS = [
    {'id': 50, 'name': '白米A', 'zone': 1, 'weight': 40, 'size': 180, 'value': 3200},
    {'id': 30, 'name': '咖啡生豆A', 'zone': 2, 'weight': 40, 'size': 360, 'value': 4500},
    {'id': 70, 'name': '稻穀A', 'zone': 3, 'weight': 60, 'size': 365, 'value': 2400},
    {'id': 20, 'name': '烘焙豆A', 'zone': 7, 'weight': 20, 'size': 90, 'value': 6000},
    {'id': 40, 'name': '米香禮盒', 'zone': 5, 'weight': 10, 'size': 45, 'value': 2500},
    {'id': 60, 'name': '蜜香紅茶', 'zone': 6, 'weight': 10, 'size': 720, 'value': 4200},
    {'id': 80, 'name': '掛耳包A', 'zone': 8, 'weight': 20, 'size': 270, 'value': 5200},
    {'id': 10, 'name': '白米B', 'zone': 1, 'weight': 50, 'size': 150, 'value': 3600},
    {'id': 35, 'name': '咖啡生豆B', 'zone': 2, 'weight': 40, 'size': 330, 'value': 5600},
    {'id': 65, 'name': '稻穀B', 'zone': 4, 'weight': 80, 'size': 300, 'value': 3000},
    {'id': 25, 'name': '烘焙豆B', 'zone': 7, 'weight': 30, 'size': 60, 'value': 8400},
    {'id': 90, 'name': '掛耳包B', 'zone': 8, 'weight': 30, 'size': 240, 'value': 6900},
]

# 生產排程工作（ADT Job），priority 越小越緊急
JOBS_NORTH = [
    {'name': '稻穀收割', 'machine': '聯合收割機', 'zone': 4, 'priority': 3},
    {'name': '生豆日曬', 'machine': '日曬棚', 'zone': 2, 'priority': 8},
    {'name': '白米碾製', 'machine': '碾米機', 'zone': 1, 'priority': 5},
    {'name': '貨架修復', 'machine': '堆高機', 'zone': 5, 'priority': 1},
]  # 產地加工組
JOBS_SOUTH = [
    {'name': '中秋禮盒包裝', 'machine': '包裝機', 'zone': 8, 'priority': 2},
    {'name': '咖啡豆烘焙', 'machine': '烘豆機', 'zone': 7, 'priority': 6},
    {'name': '掛耳包分裝', 'machine': '分裝機', 'zone': 8, 'priority': 4},
    {'name': '紅茶揉捻', 'machine': '揉捻機', 'zone': 6, 'priority': 9},
]  # 門市包裝組

# 訂單稀疏矩陣：列 = 銷售通路，行 = 商品品項，值 = 訂購箱數 1~5（三元組 [row, col, value]）
CHANNELS = ['旅行團A', '旅行團B', '網購會員', '企業禮贈', '吉安門市', '車站快閃店', '海外代購', '觀光工廠']
SKUS = ['富里米', '玉里米', '米香', '米餅', '咖啡生豆', '烘焙豆', '掛耳包', '冷萃包', '蜜香紅茶', '綜合禮盒']
ORDER_ROWS, ORDER_COLS = 8, 10
ORDER_TERMS = [[0, 2, 3], [0, 7, 1], [1, 0, 2], [1, 5, 4], [2, 3, 5], [3, 1, 1], [3, 8, 2], [4, 4, 3], [5, 0, 1], [5, 9, 5], [6, 6, 2], [7, 2, 4], [7, 5, 1]]

# 冷藏倉平面圖（揀貨機器人走迷宮）：1 = 障礙（貨架、震後倒塌的棧板），0 = 走道
MAZE_MAP = [
    '0001000100000100',
    '0101010101110101',
    '0100010001000100',
    '0111011101011110',
    '0000000100010000',
    '1101110111010111',
    '0001000100010000',
    '0111010101110110',
    '0100010100000100',
    '0101110111110101',
    '0100000000010100',
    '0111111110010000',
]


def N(label, value=None, left=None, right=None):
    return {'label': label, 'value': value, 'left': left, 'right': right}


def default_zone_tree():
    """據點管理樹（二元樹）：非葉節點 = 事業部，葉 = 實際據點，值 = 月產值（萬元）"""
    return N('米咖總公司', None,
             N('加工銷售', None, N('吉安門市', 26), N('壽豐烘豆坊', 47)),
             N('產地', None,
               N('咖啡茶線', None, N('瑞穗咖啡園', 35), N('舞鶴茶園', 12)),
               N('稻米線', None, N('玉里稻田', 68), N('富里稻田', 55))))


def all_data():
    return {'zones': ZONES, 'roads': ROADS, 'products': PRODUCTS, 'jobsNorth': JOBS_NORTH, 'jobsSouth': JOBS_SOUTH,
            'channels': CHANNELS, 'skus': SKUS, 'orderRows': ORDER_ROWS, 'orderCols': ORDER_COLS, 'orderTerms': ORDER_TERMS,
            'mazeMap': MAZE_MAP, 'zoneTree': default_zone_tree()}
