"""16. 時間複雜度實測：用不同資料量實際執行，比較「原始方法」與「優化方法」的操作次數與毫秒數"""
import math
import time
from .common import js_round
from .sorting import insertion_sort_count, _binary_insertion
from .matrix import simple_transpose_steps, fast_transpose_steps
from .structures import BST, MinHeap
from .graph import dijkstra_steps, dijkstra_heap, kruskal_steps, prim_steps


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


def benchmark(kind, sizes):
    out = []
    ident = (lambda x: x)
    for n in sizes:
        r = rng(n * 7 + 3)
        arr = [int(r() * 10000) for _ in range(n)]
        if kind == 'sort':
            t0 = _ms(); A = insertion_sort_count(arr, ident)['comparisons']; ta = _ms() - t0
            t0 = _ms(); B = _binary_insertion(arr, ident)['comparisons']; tb = _ms() - t0
            out.append({'n': n, 'a': A, 'b': B, 'ta': ta, 'tb': tb})
        elif kind == 'transpose':
            terms = []                             # 每列約 3 個非零項
            for rr in range(n):
                for cc in range(n):
                    if r() < 3 / n:
                        terms.append({'row': rr, 'col': cc, 'value': 1})
            t0 = _ms(); A = simple_transpose_steps(n, n, terms)['ops']; ta = _ms() - t0
            t0 = _ms(); B = fast_transpose_steps(n, n, terms)['ops']; tb = _ms() - t0
            out.append({'n': n, 'a': A, 'b': B, 'ta': ta, 'tb': tb})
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
            copy, ca = arr[:], 0                   # 陣列逐一掃描 O(n²)
            t0 = _ms()
            while copy:
                mi = 0
                for k in range(1, len(copy)):
                    ca += 1
                    if copy[k] < copy[mi]:
                        mi = k
                copy[mi] = copy[-1]
                copy.pop()
            ta = _ms() - t0
            h, cb = MinHeap(), 0                   # Min Heap O(n log n)
            t0 = _ms()
            for x in arr:
                h.insert({'name': '', 'v': x}, 'v')
                cb += 1 + math.ceil(math.log2(h.size()))
            while h.size():
                cb += 1 + math.ceil(math.log2(h.size()))
                h.delete_min('v')
            tb = _ms() - t0
            out.append({'n': n, 'a': ca, 'b': cb, 'ta': ta, 'tb': tb})
        elif kind == 'dijkstra':
            g = random_graph(n, 2 * n, n)
            t0 = _ms(); A = dijkstra_steps(n, g, 0); ta = _ms() - t0
            t0 = _ms(); B = dijkstra_heap(n, g, 0); tb = _ms() - t0
            out.append({'n': n, 'a': n * n, 'b': B['ops'], 'ta': ta, 'tb': tb, 'same': A['dist'] == B['dist']})
        elif kind == 'mst':
            g2 = random_graph(n, 2 * n, n + 1)
            e = len(g2)
            t0 = _ms(); k1 = kruskal_steps(n, g2); ta = _ms() - t0
            t0 = _ms(); p1 = prim_steps(n, g2, 0); tb = _ms() - t0
            out.append({'n': n, 'a': js_round(e * math.log2(e)), 'b': n * n, 'ta': ta, 'tb': tb, 'same': k1['total'] == p1['total']})
    return out
