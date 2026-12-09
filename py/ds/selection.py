"""12. 選擇樹：贏家樹 / 輸家樹（k 路合併）  建樹 O(k)，每輸出一筆重賽 O(log k)"""
from .common import INF, js


def _k_of(runs):
    k = 1
    while k < len(runs):
        k *= 2
    return k


def _head_key(runs, ptr, r):
    return runs[r][ptr[r]]['weight'] if (r < len(runs) and ptr[r] < len(runs[r])) else INF


def winner_tree_steps(runs):
    k = _k_of(runs)
    ptr, tree, steps, output = [0] * k, [None] * (2 * k), [], []

    def key(r):
        return _head_key(runs, ptr, r)

    def play(p):
        a, b = tree[2 * p], tree[2 * p + 1]
        tree[p] = a if key(a) <= key(b) else b

    for i in range(k):
        tree[k + i] = i                          # 葉節點存 run 編號
    for i in range(k - 1, 0, -1):
        play(i)                                  # 由下往上比賽

    def snap(msg, path=None):
        nodes = [{'idx': x, 'run': tree[x], 'key': key(tree[x])} for x in range(1, 2 * k)]
        steps.append({'nodes': nodes, 'k': k, 'ptr': ptr[:], 'output': output[:], 'msg': msg, 'path': path or []})

    snap('建立贏家樹：每個內部節點記錄比賽勝者（重量較輕者）')
    while key(tree[1]) != INF:
        w = tree[1]
        item = runs[w][ptr[w]]
        output.append(item)
        ptr[w] += 1
        path, p = [], (k + w) >> 1
        while p >= 1:
            play(p)
            path.append(p)
            p >>= 1
        snap('輸出冠軍 ' + js(item['name']) + '(' + js(item['weight']) + 'kg)，來自 run ' + js(w) + '；沿路徑重新比賽', path + [k + w])
    snap('合併完成，共輸出 ' + js(len(output)) + ' 筆')
    return {'steps': steps, 'output': output}


def loser_tree_steps(runs):
    k = _k_of(runs)
    ptr, loser, steps, output = [0] * k, [None] * k, [], []

    def key(r):
        return _head_key(runs, ptr, r)

    win = [None] * (2 * k)                       # 先比一次：win 存勝者、loser 存輸家
    for i in range(k):
        win[k + i] = i
    for i in range(k - 1, 0, -1):
        a, b = win[2 * i], win[2 * i + 1]
        if key(a) <= key(b):
            win[i], loser[i] = a, b
        else:
            win[i], loser[i] = b, a
    loser[0] = win[1]                            # loser[0] 存總冠軍

    def snap(msg, path=None):
        nodes = [{'idx': x, 'run': loser[x], 'key': key(loser[x])} for x in range(k)]
        steps.append({'nodes': nodes, 'k': k, 'ptr': ptr[:], 'output': output[:], 'msg': msg, 'path': path or []})

    snap('建立輸家樹：內部節點記錄「輸家」，loser[0] 是總冠軍')
    while key(loser[0]) != INF:
        w = loser[0]
        item = runs[w][ptr[w]]
        output.append(item)
        ptr[w] += 1
        cur, p, path = w, (k + w) >> 1, []
        while p >= 1:                            # 新元素只需和路徑上的輸家比
            path.append(p)
            if key(loser[p]) < key(cur):
                loser[p], cur = cur, loser[p]
            p >>= 1
        loser[0] = cur
        snap('輸出 ' + js(item['name']) + '(' + js(item['weight']) + 'kg)；新進者沿路徑只和輸家比賽', path + [0])
    snap('合併完成，共輸出 ' + js(len(output)) + ' 筆')
    return {'steps': steps, 'output': output}
