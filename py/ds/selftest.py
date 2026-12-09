"""17. 自我檢測：用隨機資料把每個資料結構與演算法跑一遍，並用「最笨但一定對」的方法交叉驗證
（例如背包 DP 對照暴力列舉、Dijkstra 對照 Bellman-Ford）。按一次就重新產生一批亂數資料。"""
import time
from .common import INF
from .structures import Stack, CircularQueue, MinHeap, BST, DisjointSet
from .sorting import insertion_sort_steps, binary_insertion_sort
from .matrix import simple_transpose_steps, fast_transpose_steps
from .recursion import hanoi_steps, maze_stack_steps, maze_bfs
from .trees import (inorder, preorder, postorder, levelorder, build_in_pre, build_in_post, build_in_level,
                    infix_to_postfix_steps, postfix_to_tree, leftist_insert, leftist_delete_min, is_complete, count_nodes)
from .selection import winner_tree_steps, loser_tree_steps
from .knapsack import knapsack01
from .graph import dijkstra_steps, dijkstra_heap, kruskal_steps, prim_steps, sollin_steps, bfs_steps, dfs_steps
from .benchmark import rng, random_graph


def _bubble(a):
    """驗證用的對照組：最簡單的氣泡排序（不使用內建 sorted，全部手寫）"""
    a = list(a)
    for i in range(len(a)):
        for j in range(len(a) - 1 - i):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
    return a


def self_test(seed=None):
    seed = int(seed) if seed else int(time.time() * 1000) % 1000000
    r = rng(seed)
    ri = lambda lo, hi: lo + int(r() * (hi - lo + 1))
    results = []

    def check(group, name, ok, detail=''):
        results.append({'group': group, 'name': name, 'ok': bool(ok), 'detail': detail})

    def run(group, name, fn):
        try:
            ok, detail = fn()
            check(group, name, ok, detail)
        except Exception as e:                       # 任何例外都算失敗，並顯示原因
            check(group, name, False, '例外：' + str(e))

    # ---------- 陣列與排序 ----------
    def t_sort():
        prods = [{'id': i, 'name': 'P%d' % i, 'weight': ri(1, 100)} for i in range(40)]
        a = [p['weight'] for p in insertion_sort_steps(prods, 'weight', True)['sorted']]
        b = [p['weight'] for p in binary_insertion_sort(prods, 'weight', True)['sorted']]
        ref = _bubble([p['weight'] for p in prods])
        return a == ref and b == ref, '40 筆隨機重量，與氣泡排序結果相同'
    run('排序', '插入排序 / 二分插入排序', t_sort)

    def t_stable():
        prods = [{'id': i, 'name': 'P%d' % i, 'weight': ri(1, 5)} for i in range(30)]
        s = insertion_sort_steps(prods, 'weight', True)['sorted']
        ok = all(not (s[i]['weight'] == s[i + 1]['weight'] and s[i]['id'] > s[i + 1]['id']) for i in range(len(s) - 1))
        return ok, '重量相同時保持原本順序（穩定排序）'
    run('排序', '插入排序是穩定排序', t_stable)

    def t_transpose():
        R, C = ri(5, 12), ri(5, 12)
        terms = [{'row': i, 'col': j, 'value': ri(1, 9)} for i in range(R) for j in range(C) if r() < 0.25]
        a = simple_transpose_steps(R, C, terms)['result']
        b = fast_transpose_steps(R, C, terms)['result']
        dense = [[0] * R for _ in range(C)]
        for t in terms:
            dense[t['col']][t['row']] = t['value']
        ref = [{'row': i, 'col': j, 'value': dense[i][j]} for i in range(C) for j in range(R) if dense[i][j]]
        return a == ref and b == ref, '%d×%d 矩陣、%d 個非零項，與直接轉置二維陣列相同' % (R, C, len(terms))
    run('矩陣', '一般轉置 = 快速轉置 = 二維陣列轉置', t_transpose)

    # ---------- 堆疊、佇列、遞迴 ----------
    def t_stack():
        s, ref = Stack(2), []
        for _ in range(50):
            if ref and r() < 0.4:
                if s.pop() != ref.pop():
                    return False, 'pop 結果不符'
            else:
                x = ri(0, 999)
                s.push(x)
                ref.append(x)
        return s.to_array() == ref, '50 次隨機 push/pop，容量自動加倍'
    run('堆疊與佇列', 'Stack 後進先出 LIFO', t_stack)

    def t_queue():
        q, ref = CircularQueue(6), []
        for _ in range(80):
            if ref and (r() < 0.45 or len(ref) == 5):
                if q.deleteq() != ref.pop(0):
                    return False, 'deleteq 結果不符'
            else:
                x = ri(0, 999)
                q.addq(x)
                ref.append(x)
        return q.to_array() == ref, '80 次隨機 addq/deleteq，rear 繞回陣列開頭多次'
    run('堆疊與佇列', '環狀佇列 先進先出 FIFO', t_queue)

    def t_hanoi():
        n = ri(3, 6)
        steps = hanoi_steps(n, ['A', 'B', 'C'])
        steps = steps['steps'] if isinstance(steps, dict) else steps
        moves = [s for s in steps if s.get('move')]
        legal = all(all(p[i] > p[i + 1] for i in range(len(p) - 1)) for s in steps for p in s['pegs'])
        final = steps[-1]['pegs']
        return len(moves) == 2 ** n - 1 and legal and final[2] == list(range(n, 0, -1)), \
            '%d 箱：%d 次搬運 = 2^%d−1，過程中大箱永遠在小箱下面' % (n, len(moves), n)
    run('遞迴', '河內之塔', t_hanoi)

    def t_maze():
        H, W = 8, 10
        while True:
            m = [[1 if r() < 0.28 else 0 for _ in range(W)] for _ in range(H)]
            m[0][0] = m[H - 1][W - 1] = 0
            b = maze_bfs(m, [0, 0], [H - 1, W - 1], 8)
            if b['path']:
                break
        a = maze_stack_steps(m, [0, 0], [H - 1, W - 1], 8)
        # 對照：最笨的方法——反覆放鬆每一格的距離直到不再變（Bellman-Ford 風格）
        d = [[INF] * W for _ in range(H)]
        d[0][0] = 0
        changed = True
        while changed:
            changed = False
            for x in range(H):
                for y in range(W):
                    if m[x][y] or d[x][y] == INF:
                        continue
                    for dx in (-1, 0, 1):
                        for dy in (-1, 0, 1):
                            g, h = x + dx, y + dy
                            if (dx or dy) and 0 <= g < H and 0 <= h < W and not m[g][h] and d[x][y] + 1 < d[g][h]:
                                d[g][h] = d[x][y] + 1
                                changed = True
        valid = all(abs(p[0] - q[0]) <= 1 and abs(p[1] - q[1]) <= 1 and not m[q[0]][q[1]] for p, q in zip(a['path'], a['path'][1:]))
        return a['found'] and valid and len(b['path']) - 1 == d[H - 1][W - 1] and len(a['path']) >= len(b['path']), \
            '隨機倉庫：堆疊找到 %d 步可行路徑，BFS %d 步 = 真正最短' % (len(a['path']) - 1, len(b['path']) - 1)
    run('遞迴', '老鼠走迷宮：堆疊可行、BFS 最短', t_maze)

    def t_nocut():
        H, W = 8, 10
        while True:
            m = [[1 if r() < 0.3 else 0 for _ in range(W)] for _ in range(H)]
            m[0][0] = m[H - 1][W - 1] = 0
            b = maze_bfs(m, [0, 0], [H - 1, W - 1], 'safe')
            if b['path']:
                break
        a = maze_stack_steps(m, [0, 0], [H - 1, W - 1], 'safe')
        def clean(path):
            return all(p[0] == q[0] or p[1] == q[1] or (not m[q[0]][p[1]] and not m[p[0]][q[1]]) for p, q in zip(path, path[1:]))
        return clean(a['path']) and clean(b['path']), '「不可切角」模式：每一步斜走時，旁邊兩格都是空地'
    run('遞迴', '迷宮不可切角（機器人不能斜穿夾縫）', t_nocut)

    # ---------- 樹 ----------
    def rand_tree(n):
        bst, keys = BST(), []
        while len(keys) < n:
            k = ri(1, 999)
            if k not in keys:
                keys.append(k)
                bst.insert(k)
        return bst, keys

    def t_bst():
        bst, keys = rand_tree(30)
        ino = [x['key'] for x in inorder(bst.root, [])]
        ok = ino == _bubble(keys) and all(bst.search(k)['found'] for k in keys)
        for k in keys[:12]:
            bst.remove(k)
        ino2 = [x['key'] for x in inorder(bst.root, [])]
        return ok and ino2 == _bubble(keys[12:]) and not bst.search(keys[0])['found'], '30 個隨機編號：中序遞增、每個都找得到；刪除 12 個後仍是 BST'
    run('樹', '二元搜尋樹 插入 / 搜尋 / 刪除', t_bst)

    def t_rebuild():
        bst, keys = rand_tree(15)
        lab = lambda xs: [x['label'] for x in xs]
        ino, pre, post, lvl = lab(inorder(bst.root, [])), lab(preorder(bst.root, [])), lab(postorder(bst.root, [])), lab(levelorder(bst.root))
        a, b, c = build_in_pre(ino, pre), build_in_post(ino, post), build_in_level(ino, lvl)
        return lab(postorder(a, [])) == post and lab(preorder(b, [])) == pre and lab(postorder(c, [])) == post, \
            '15 節點隨機樹：用 中序＋前序／後序／層序 重建，三棵都和原樹相同'
    run('樹', '走訪與重建唯一二元樹', t_rebuild)

    def t_complete():
        bst, keys = rand_tree(12)
        n = count_nodes(bst.root)
        idx = {}

        def number(t, i):                             # 依陣列表示法編號：左 2i、右 2i+1
            if t:
                idx[t['id']] = i
                number(t['left'], 2 * i)
                number(t['right'], 2 * i + 1)
        number(bst.root, 1)
        ref = max(idx.values()) == n                  # 完全二元樹 ⇔ 最大編號 = 節點數
        return is_complete(bst.root) == ref, '用陣列編號法對照：%s完全二元樹' % ('是' if ref else '不是')
    run('樹', '完全二元樹判斷', t_complete)

    def t_expr():
        vals = {'a': ri(1, 9), 'b': ri(1, 9), 'c': ri(1, 9), 'd': ri(1, 9)}
        expr = '(a+b)*c-d/b'
        post = infix_to_postfix_steps(expr)['postfix']
        tree = postfix_to_tree(post)

        def ev(t):
            if t['label'] in vals:
                return vals[t['label']]
            x, y = ev(t['left']), ev(t['right'])
            return {'+': x + y, '-': x - y, '*': x * y, '/': x / y}[t['label']]
        ref = (vals['a'] + vals['b']) * vals['c'] - vals['d'] / vals['b']
        return abs(ev(tree) - ref) < 1e-9 and ''.join(post) == 'ab+c*db/-', '後序 %s，運算式樹算出 %.4g' % (' '.join(post), ref)
    run('樹', '中序轉後序 + 運算式樹', t_expr)

    def t_heap():
        h, xs = MinHeap(), [ri(1, 99) for _ in range(40)]
        for i, x in enumerate(xs):
            h.insert({'name': str(i), 'p': x}, 'p')
        heap_ok = all(h.items()[i]['p'] >= h.items()[(i + 1) // 2 - 1]['p'] for i in range(1, h.size()))
        out = [h.delete_min('p')['p'] for _ in range(40)]
        return heap_ok and out == _bubble(xs), '40 項工作：每個父節點 ≤ 子節點，deleteMin 依序取出'
    run('優先佇列', 'Min Heap', t_heap)

    def t_leftist():
        A = B = None
        xs = [ri(1, 99) for _ in range(30)]
        for i, x in enumerate(xs):
            if i % 2:
                A = leftist_insert(A, {'name': str(i), 'priority': x})
            else:
                B = leftist_insert(B, {'name': str(i), 'priority': x})
        from .trees import leftist_merge
        root = leftist_merge(A, B)

        def ok(t):
            if not t:
                return True
            sl = t['left']['s'] if t['left'] else 0
            sr = t['right']['s'] if t['right'] else 0
            return sl >= sr and t['s'] == 1 + sr and ok(t['left']) and ok(t['right'])
        prop = ok(root)
        out = []
        while root:
            d = leftist_delete_min(root)
            out.append(d['min']['priority'])
            root = d['root']
        return prop and out == _bubble(xs), '兩組各 15 項合併：每個節點 s(左) ≥ s(右)，依序取出正確'
    run('優先佇列', 'Leftist Tree 合併', t_leftist)

    def t_select():
        k = ri(3, 6)
        runs = []
        for z in range(k):
            ws = _bubble([ri(1, 80) for _ in range(ri(1, 5))])
            runs.append([{'name': '%d-%d' % (z, i), 'weight': w} for i, w in enumerate(ws)])
        allw = _bubble([p['weight'] for rr in runs for p in rr])
        a = [p['weight'] for p in winner_tree_steps(runs)['output']]
        b = [p['weight'] for p in loser_tree_steps(runs)['output']]
        return a == allw and b == allw, '%d 個據點的已排序序列合併，贏家樹與輸家樹輸出都正確' % k
    run('選擇樹', '贏家樹 / 輸家樹 k 路合併', t_select)

    # ---------- 背包 ----------
    def t_knap():
        items = [{'name': str(i), 'weight': 10 * ri(1, 6), 'value': ri(100, 900)} for i in range(12)]
        cap = 10 * ri(8, 20)
        dp = knapsack01(items, cap, 10)
        best = 0
        for mask in range(1 << len(items)):           # 暴力列舉全部 2^12 = 4096 種組合
            w = v = 0
            for i in range(len(items)):
                if mask >> i & 1:
                    w += items[i]['weight']
                    v += items[i]['value']
            if w <= cap and v > best:
                best = v
        cw = sum_w = 0
        for i in dp['chosen']:
            sum_w += items[i]['weight']
            cw += items[i]['value']
        return dp['best'] == best and cw == best and sum_w <= cap, '12 批貨、上限 %d kg：DP = 暴力列舉 4096 種 = %d' % (cap, best)
    run('動態規劃', '0/1 背包 DP = 暴力解', t_knap)

    # ---------- 圖 ----------
    n = ri(8, 14)
    edges = random_graph(n, n, seed)

    def t_disjoint():
        ds, label = DisjointSet(n), list(range(n))
        for _ in range(n):
            a, b = ri(0, n - 1), ri(0, n - 1)
            ds.union(a, b)
            la, lb = label[a], label[b]                   # 對照：最笨的「改名」法
            label = [la if x == lb else x for x in label]
        ok = all((ds.find(i) == ds.find(j)) == (label[i] == label[j]) for i in range(n) for j in range(n))
        sizes = all(-ds.parent[i] == label.count(label[i]) for i in range(n) if ds.parent[i] < 0)
        return ok and sizes, '%d 個據點隨機合併：與逐一改名的結果相同，根節點記錄的大小正確' % n
    run('圖', 'Disjoint Set（加權合併 + 路徑壓縮）', t_disjoint)

    def t_dijkstra():
        a, b = dijkstra_steps(n, edges, 0)['dist'], dijkstra_heap(n, edges, 0)['dist']
        d = [INF] * n
        d[0] = 0
        for _ in range(n - 1):                            # Bellman-Ford 對照
            for e in edges:
                if d[e['u']] + e['w'] < d[e['v']]:
                    d[e['v']] = d[e['u']] + e['w']
                if d[e['v']] + e['w'] < d[e['u']]:
                    d[e['u']] = d[e['v']] + e['w']
        return a == d and b == d, '%d 頂點 %d 條邊：陣列版 = Heap 版 = Bellman-Ford' % (n, len(edges))
    run('圖', 'Dijkstra 最短路徑', t_dijkstra)

    def t_mst():
        k, p, s = kruskal_steps(n, edges), prim_steps(n, edges, 0), sollin_steps(n, edges)
        # 對照：生成樹必須剛好 n−1 條邊、連通且不成環
        ds = DisjointSet(n)
        acyclic = all(ds.union(edges[i]['u'], edges[i]['v']) for i in k['tree'])
        return k['total'] == p['total'] == s['total'] and len(k['tree']) == n - 1 and acyclic, \
            'Kruskal = Prim = Sollin = %d，%d 條邊、不成環' % (k['total'], n - 1)
    run('圖', '最小成本生成樹（三種方法一致）', t_mst)

    def t_traverse():
        a, b = dfs_steps(n, edges, 0)['order'], bfs_steps(n, edges, 0)['order']
        return _bubble(a) == list(range(n)) and _bubble(b) == list(range(n)) and a[0] == b[0] == 0, \
            'DFS 與 BFS 都恰好拜訪全部 %d 個據點各一次' % n
    run('圖', 'DFS / BFS 走訪', t_traverse)

    passed = sum(1 for x in results if x['ok'])
    return {'seed': seed, 'results': results, 'passed': passed, 'total': len(results)}
