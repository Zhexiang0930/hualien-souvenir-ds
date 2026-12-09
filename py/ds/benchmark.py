"""16. 時間複雜度實測：用不同資料量實際執行，比較「原始方法」與「優化方法」的操作次數與毫秒數"""
import math
import time
from .common import js_round
from .sorting import insertion_sort_count, _binary_insertion
from .structures import BST


def rng(seed):
    """固定種子的線性同餘亂數（與 JavaScript 版相同的浮點運算，實驗可重現）"""
    x = [float(seed or 12345)]

    def r():
        x[0] = (x[0] * 1103515245.0 + 12345.0) % 2147483648.0
        return x[0] / 2147483648.0
    return r


def random_graph(n, extra, seed):
    r, edges = rng(seed), []
    for i in range(1, n):                          # 先保證連通
        edges.append({'u': int(r() * i), 'v': i, 'w': 1 + int(r() * 20)})
    for _ in range(extra):
        u, v = int(r() * n), int(r() * n)
        if u != v:
            edges.append({'u': u, 'v': v, 'w': 1 + int(r() * 20)})
    return edges


def _ms():
    return time.perf_counter() * 1000


# ---------------------------------------------------------------
# 以下是「純計算」版本：不記錄動畫步驟，只在每次基本操作時把計數器 +1，
# 這樣量到的操作次數與毫秒數都是真的，不是用公式推估。
# ---------------------------------------------------------------
class CountingHeap:
    """陣列實作的 Min Heap（索引從 1 開始），每次比較都計數"""
    def __init__(self):
        self.a, self.ops = [None], 0

    def size(self):
        return len(self.a) - 1

    def push(self, key, val):
        a = self.a
        a.append((key, val))
        i = len(a) - 1
        while i > 1:                                   # bubble up
            self.ops += 1
            p = i >> 1
            if a[p][0] <= a[i][0]:
                break
            a[p], a[i] = a[i], a[p]
            i = p

    def pop(self):
        a = self.a
        top, last = a[1], a.pop()
        n = len(a) - 1
        if n:
            a[1] = last
            i = 1
            while 2 * i <= n:                          # trickle down
                c = 2 * i
                if c + 1 <= n:
                    self.ops += 1
                    if a[c + 1][0] < a[c][0]:
                        c += 1
                self.ops += 1
                if a[i][0] <= a[c][0]:
                    break
                a[i], a[c] = a[c], a[i]
                i = c
        return top


def simple_transpose_count(cols, terms):
    b, ops = [], 0
    for c in range(cols):                              # 每一行都掃過全部非零項
        for t in terms:
            ops += 1
            if t[1] == c:
                b.append((t[1], t[0], t[2]))
    return b, ops


def fast_transpose_count(cols, terms):
    ops = 0
    row_terms = [0] * cols
    for t in terms:                                    # 第 1 遍：數每一行的非零項
        row_terms[t[1]] += 1
        ops += 1
    pos = [0] * cols
    for c in range(1, cols):                           # 起始位置
        pos[c] = pos[c - 1] + row_terms[c - 1]
        ops += 1
    b = [None] * len(terms)
    for t in terms:                                    # 第 2 遍：直接放到正確位置
        b[pos[t[1]]] = (t[1], t[0], t[2])
        pos[t[1]] += 1
        ops += 1
    return b, ops


def adjacency(n, edges):
    adj = [[] for _ in range(n)]
    for e in edges:
        adj[e['u']].append((e['v'], e['w']))
        adj[e['v']].append((e['u'], e['w']))
    return adj


def dijkstra_array_count(n, adj, s):
    INF = float('inf')
    dist, done, ops = [INF] * n, [False] * n, 0
    dist[s] = 0
    for _ in range(n):
        u, best = -1, INF
        for v in range(n):                             # 掃描全部頂點找最近的
            ops += 1
            if not done[v] and dist[v] < best:
                u, best = v, dist[v]
        if u < 0:
            break
        done[u] = True
        for v, w in adj[u]:
            ops += 1
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
    return dist, ops


def dijkstra_heap_count(n, adj, s):
    INF = float('inf')
    dist, h, ops = [INF] * n, CountingHeap(), 0
    dist[s] = 0
    h.push(0, s)
    while h.size():
        d, u = h.pop()
        if d > dist[u]:
            continue
        for v, w in adj[u]:
            ops += 1
            if d + w < dist[v]:
                dist[v] = d + w
                h.push(dist[v], v)
    return dist, ops + h.ops


def prim_array_count(n, adj):
    INF = float('inf')
    key, done, ops, total = [INF] * n, [False] * n, 0, 0
    key[0] = 0
    for _ in range(n):
        u, best = -1, INF
        for v in range(n):
            ops += 1
            if not done[v] and key[v] < best:
                u, best = v, key[v]
        if u < 0:
            break
        done[u] = True
        total += best
        for v, w in adj[u]:
            ops += 1
            if not done[v] and w < key[v]:
                key[v] = w
    return total, ops


def prim_heap_count(n, adj):
    done, h, ops, total = [False] * n, CountingHeap(), 0, 0
    h.push(0, 0)
    while h.size():
        w, u = h.pop()
        if done[u]:
            continue
        done[u] = True
        total += w
        for v, wv in adj[u]:
            ops += 1
            if not done[v]:
                h.push(wv, v)
    return total, ops + h.ops


def kruskal_count(n, edges):
    h = CountingHeap()
    for e in edges:
        h.push(e['w'], (e['u'], e['v']))
    parent, ops, total, used = [-1] * n, 0, 0, 0

    def find(x):
        nonlocal ops
        r = x
        while parent[r] >= 0:
            ops += 1
            r = parent[r]
        while parent[x] >= 0 and parent[x] != r:        # 路徑壓縮
            parent[x], x = r, parent[x]
        return r
    while h.size() and used < n - 1:
        w, (u, v) = h.pop()
        a, b = find(u), find(v)
        if a != b:
            if parent[a] > parent[b]:
                a, b = b, a
            parent[a] += parent[b]
            parent[b] = a
            total += w
            used += 1
    return total, ops + h.ops


def knapsack_2d(items, W):
    n = len(items)
    dp = [[0] * (W + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        w, v = items[i - 1]
        for c in range(W + 1):
            dp[i][c] = dp[i - 1][c]
            if w <= c and dp[i - 1][c - w] + v > dp[i][c]:
                dp[i][c] = dp[i - 1][c - w] + v
    return dp[n][W], (n + 1) * (W + 1)


def knapsack_1d(items, W):
    dp = [0] * (W + 1)                                  # 滾動陣列：只留一列
    for w, v in items:
        for c in range(W, w - 1, -1):                   # 由大到小，避免同一件用兩次
            if dp[c - w] + v > dp[c]:
                dp[c] = dp[c - w] + v
    return dp[W], W + 1


def _timed(f, *a):
    t0 = _ms()
    r = f(*a)
    return r, _ms() - t0


def benchmark(kind, sizes):
    out = []
    ident = (lambda x: x)
    for n in sizes:
        r = rng(n * 7 + 3)
        arr = [int(r() * 10000) for _ in range(n)]
        if kind == 'sort':
            A, ta = _timed(insertion_sort_count, arr, ident)
            B, tb = _timed(_binary_insertion, arr, ident)
            out.append({'n': n, 'a': A['comparisons'], 'b': B['comparisons'], 'ta': ta, 'tb': tb, 'same': A['sorted'] == B['sorted']})
        elif kind == 'transpose':
            terms = []                             # 每列約 3 個非零項
            for rr in range(n):
                for cc in range(n):
                    if r() < 3 / n:
                        terms.append((rr, cc, 1))
            (ba, A), ta = _timed(simple_transpose_count, n, terms)
            (bb, B), tb = _timed(fast_transpose_count, n, terms)
            out.append({'n': n, 'a': A, 'b': B, 'ta': ta, 'tb': tb, 'same': ba == bb})
        elif kind == 'search':
            arr = list(range(1, n + 1))            # 不重複的商品編號，再用 Fisher-Yates 洗牌
            for i in range(n - 1, 0, -1):
                sw = int(r() * (i + 1))
                arr[i], arr[sw] = arr[sw], arr[i]
            bst = BST()
            for k in arr:
                bst.insert(k, None)
            la = lb = 0
            q = 200
            t0 = _ms()
            for _ in range(q):
                key, c = arr[int(r() * n)], 0
                for v in arr:                      # 逐筆搜尋
                    c += 1
                    if v == key:
                        break
                la += c
            ta = _ms() - t0
            t0 = _ms()
            for _ in range(q):
                lb += len(bst.search(arr[int(r() * n)])['path'])
            tb = _ms() - t0
            out.append({'n': n, 'a': js_round(la / q), 'b': js_round(lb / q), 'ta': ta, 'tb': tb})
        elif kind == 'pq':
            copy, ca, outa = arr[:], 0, []         # 陣列逐一掃描 O(n²)
            t0 = _ms()
            while copy:
                mi = 0
                for k in range(1, len(copy)):
                    ca += 1
                    if copy[k] < copy[mi]:
                        mi = k
                outa.append(copy[mi])
                copy[mi] = copy[-1]
                copy.pop()
            ta = _ms() - t0
            h, outb = CountingHeap(), []           # Min Heap O(n log n)：真的計算比較次數
            t0 = _ms()
            for x in arr:
                h.push(x, None)
            while h.size():
                outb.append(h.pop()[0])
            tb = _ms() - t0
            out.append({'n': n, 'a': ca, 'b': h.ops, 'ta': ta, 'tb': tb, 'same': outa == outb})
        elif kind == 'dijkstra':
            adj = adjacency(n, random_graph(n, 2 * n, n))
            (da, A), ta = _timed(dijkstra_array_count, n, adj, 0)
            (db, B), tb = _timed(dijkstra_heap_count, n, adj, 0)
            out.append({'n': n, 'a': A, 'b': B, 'ta': ta, 'tb': tb, 'same': da == db})
        elif kind == 'mst':
            g2 = random_graph(n, 2 * n, n + 1)
            (ka, A), ta = _timed(kruskal_count, n, g2)
            (pa, B), tb = _timed(prim_array_count, n, adjacency(n, g2))
            out.append({'n': n, 'a': B, 'b': A, 'ta': tb, 'tb': ta, 'same': ka == pa})
        elif kind == 'prim':
            adj = adjacency(n, random_graph(n, 2 * n, n + 2))
            (pa, A), ta = _timed(prim_array_count, n, adj)
            (pb, B), tb = _timed(prim_heap_count, n, adj)
            out.append({'n': n, 'a': A, 'b': B, 'ta': ta, 'tb': tb, 'same': pa == pb})
        elif kind == 'knap':
            items = [(1 + int(r() * 30), 1 + int(r() * 100)) for _ in range(40)]   # 40 批貨，載重上限 n
            (va, A), ta = _timed(knapsack_2d, items, n)
            (vb, B), tb = _timed(knapsack_1d, items, n)
            out.append({'n': n, 'a': A, 'b': B, 'ta': ta, 'tb': tb, 'same': va == vb})
    return out
