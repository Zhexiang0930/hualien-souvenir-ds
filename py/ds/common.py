"""共用小工具：深拷貝、節點編號、模仿 JavaScript 的字串與四捨五入規則（讓訊息與原版一致）"""
import copy
import math

INF = float('inf')


def clone(o):
    """深拷貝（步驟紀錄要存「當下的快照」）"""
    return copy.deepcopy(o)


_seq = [0]


def next_id():
    """樹節點的唯一編號（前端用 id 標示要上色的節點）"""
    _seq[0] += 1
    return _seq[0]


def js(x):
    """把值轉成和 JavaScript 字串相接時相同的樣子，例如 [3, 4] → '3,4'、15.0 → '15'"""
    if isinstance(x, bool):
        return 'true' if x else 'false'
    if isinstance(x, float):
        if x == INF:
            return 'Infinity'
        if x.is_integer():
            return str(int(x))
        return repr(x)
    if isinstance(x, (list, tuple)):
        return ','.join(js(v) for v in x)
    if x is None:
        return 'null'
    return str(x)


def js_round(x):
    """JavaScript 的 Math.round（.5 一律進位）"""
    return int(math.floor(x + 0.5))
