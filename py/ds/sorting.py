"""陣列與排序：插入排序（含步驟）、二分插入排序、陣列位址計算"""
from .common import clone, js


def insertion_sort_steps(lst, key, ascending=True):
    """3. 插入排序  O(n²)，最佳 O(n)，穩定排序；回傳每一步的快照給前端播放"""
    a, steps, comparisons, moves = clone(lst), [], 0, 0

    def greater(x, y):
        return x[key] > y[key] if ascending else x[key] < y[key]

    steps.append({'arr': clone(a), 'i': -1, 'j': -1, 'sortedUpTo': 0, 'msg': '初始陣列，a[0] 視為已排序'})
    for i in range(1, len(a)):
        cur, j = a[i], i - 1
        steps.append({'arr': clone(a), 'i': i, 'j': j, 'sortedUpTo': i - 1, 'msg': '取出 a[' + js(i) + ']=' + js(cur['name']) + '(' + js(cur[key]) + ') 準備插入'})
        while j >= 0:
            comparisons += 1
            if not greater(a[j], cur):
                break
            a[j + 1] = a[j]
            moves += 1
            steps.append({'arr': clone(a), 'i': i, 'j': j, 'sortedUpTo': i, 'shift': j + 1, 'msg': js(a[j]['name']) + '(' + js(a[j][key]) + ') 往右移一格'})
            j -= 1
        a[j + 1] = cur
        moves += 1
        steps.append({'arr': clone(a), 'i': i, 'j': j + 1, 'sortedUpTo': i, 'insert': j + 1, 'msg': '把 ' + js(cur['name']) + ' 插入到位置 ' + js(j + 1)})
    steps.append({'arr': clone(a), 'i': -1, 'j': -1, 'sortedUpTo': len(a) - 1, 'done': True,
                  'msg': '排序完成：比較 ' + js(comparisons) + ' 次，搬移 ' + js(moves) + ' 次'})
    return {'sorted': a, 'steps': steps, 'comparisons': comparisons, 'moves': moves}


def _binary_insertion(lst, keyf):
    a, comps, moves = list(lst), 0, 0
    for i in range(1, len(a)):
        cur, lo, hi = a[i], 0, i - 1
        while lo <= hi:                                 # 二元搜尋插入位置
            mid = (lo + hi) >> 1
            comps += 1
            if keyf(a[mid]) > keyf(cur):
                hi = mid - 1
            else:
                lo = mid + 1
        for j in range(i - 1, lo - 1, -1):              # 元素仍需逐一往右搬
            a[j + 1] = a[j]
            moves += 1
        a[lo] = cur
        moves += 1
    return {'sorted': a, 'comparisons': comps, 'moves': moves}


def binary_insertion_sort(lst, key, ascending=True):
    """二分插入排序：比較次數 O(n log n)，搬移仍 O(n²)。key 是欄位名稱"""
    return _binary_insertion(lst, (lambda p: p[key]) if ascending else (lambda p: -p[key]))


def insertion_sort_count(lst, keyf):
    """只計算次數的插入排序（效能實測用）"""
    a, comps, moves = list(lst), 0, 0
    for i in range(1, len(a)):
        cur, j = a[i], i - 1
        while j >= 0:
            comps += 1
            if keyf(a[j]) <= keyf(cur):
                break
            a[j + 1] = a[j]
            moves += 1
            j -= 1
        a[j + 1] = cur
        moves += 1
    return {'sorted': a, 'comparisons': comps, 'moves': moves}


def array_address(base, elem_size, rows, cols, i, j, row_major):
    """4. 陣列空間計算：Row-major / Column-major 位址公式"""
    offset = (i * cols + j) if row_major else (j * rows + i)
    if row_major:
        formula = 'α + (i×n + j)×s = ' + js(base) + ' + (' + js(i) + '×' + js(cols) + ' + ' + js(j) + ')×' + js(elem_size)
    else:
        formula = 'α + (j×m + i)×s = ' + js(base) + ' + (' + js(j) + '×' + js(rows) + ' + ' + js(i) + ')×' + js(elem_size)
    return {'offset': offset, 'address': base + offset * elem_size, 'formula': formula}
