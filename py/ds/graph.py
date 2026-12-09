"""15. 圖：鄰接串列、DFS、BFS、Dijkstra（陣列版 / Heap 版）、Kruskal、Prim、Sollin
邊的格式：{'u', 'v', 'w', 'closed'}；closed=True 代表道路中斷"""
import math
from .common import INF, js
from .structures import CircularQueue, MinHeap, DisjointSet


def adjacency(n, edges):
    adj = [[] for _ in range(n)]
    for i, e in enumerate(edges):
        if e.get('closed'):
            continue
        adj[e['u']].append({'v': e['v'], 'w': e['w'], 'e': i})
        adj[e['v']].append({'v': e['u'], 'w': e['w'], 'e': i})
    for a in adj:                                  # 依頂點編號排序（插入排序）
        for j in range(1, len(a)):
            x, k = a[j], j - 1
            while k >= 0 and a[k]['v'] > x['v']:
                a[k + 1] = a[k]
                k -= 1
            a[k + 1] = x
    return adj


def dfs_steps(n, edges, s):
    adj, visited, order, tree_edges, steps = adjacency(n, edges), [False] * n, [], [], []

    def dfs(v):                                    # 遞迴 = 系統堆疊
        visited[v] = True
        order.append(v)
        steps.append({'visit': order[:], 'cur': v, 'treeEdges': tree_edges[:], 'msg': '拜訪 ' + js(v)})
        for a in adj[v]:
            if not visited[a['v']]:
                tree_edges.append(a['e'])
                dfs(a['v'])
    dfs(s)
    return {'order': order, 'steps': steps, 'treeEdges': tree_edges}


def bfs_steps(n, edges, s):
    adj, visited, order, tree_edges, steps = adjacency(n, edges), [False] * n, [], [], []
    q = CircularQueue(n + 1)
    visited[s] = True
    q.addq(s)
    while not q.is_empty():
        v = q.deleteq()
        order.append(v)
        for a in adj[v]:
            u = a['v']
            if not visited[u]:
                visited[u] = True
                q.addq(u)
                tree_edges.append(a['e'])
        steps.append({'visit': order[:], 'cur': v, 'queue': q.to_array(), 'treeEdges': tree_edges[:], 'msg': '取出 ' + js(v) + '，鄰居加入佇列'})
    return {'order': order, 'steps': steps, 'treeEdges': tree_edges}


def dijkstra_steps(n, edges, s):
    """Dijkstra（課本陣列版 O(n²)）"""
    cost = [[0 if i == j else INF for j in range(n)] for i in range(n)]
    for e in edges:
        if not e.get('closed') and e['w'] < cost[e['u']][e['v']]:
            cost[e['u']][e['v']] = e['w']
            cost[e['v']][e['u']] = e['w']
    dist = [cost[s][i] for i in range(n)]
    found = [False] * n
    prev = [s if (cost[s][i] < INF and i != s) else -1 for i in range(n)]
    found[s] = True
    steps = [{'dist': dist[:], 'found': found[:], 'prev': prev[:], 'cur': s, 'msg': '起點 ' + js(s) + '，dist 初始化為直接相連的成本'}]
    ops = 0
    for _ in range(n - 1):
        u, mn = -1, INF
        for j in range(n):                         # 找未確定中最近的頂點
            ops += 1
            if not found[j] and dist[j] < mn:
                mn, u = dist[j], j
        if u == -1:
            break
        found[u] = True
        upd = []
        for w in range(n):
            ops += 1
            if not found[w] and dist[u] + cost[u][w] < dist[w]:
                dist[w] = dist[u] + cost[u][w]
                prev[w] = u
                upd.append(w)
        steps.append({'dist': dist[:], 'found': found[:], 'prev': prev[:], 'cur': u,
                      'msg': '選出未確定中最近的 ' + js(u) + '（dist=' + js(mn) + '），更新 ' + (', '.join(js(x) for x in upd) if upd else '無')})
    return {'dist': dist, 'prev': prev, 'steps': steps, 'ops': ops}


def path_to(prev, t):
    p = []
    while t != -1:
        p.append(t)
        t = prev[t]
    return [p[i] for i in range(len(p) - 1, -1, -1)]


def dijkstra_heap(n, edges, s):
    """Dijkstra（Min Heap 版，延遲刪除）  O((n + e) log e)"""
    adj, dist, prev, done, ops = adjacency(n, edges), [INF] * n, [-1] * n, [False] * n, 0
    dist[s] = 0
    h = MinHeap()
    h.insert({'name': js(s), 'v': s, 'd': 0}, 'd')
    while h.size():
        x = h.delete_min('d')
        if done[x['v']]:
            continue
        done[x['v']] = True
        for a in adj[x['v']]:
            ops += 1
            if dist[x['v']] + a['w'] < dist[a['v']]:
                dist[a['v']] = dist[x['v']] + a['w']
                prev[a['v']] = x['v']
                h.insert({'name': js(a['v']), 'v': a['v'], 'd': dist[a['v']]}, 'd')
    return {'dist': dist, 'prev': prev, 'ops': ops + h.ops}      # 實際計數：鬆弛次數 + Heap 比較次數


def kruskal_steps(n, edges):
    """Kruskal：邊放進 Min Heap 取最小，Disjoint Set 檢查是否成環  O(e log e)"""
    heap, ds, T, steps, total = MinHeap(), DisjointSet(n), [], [], 0
    for i, e in enumerate(edges):
        if not e.get('closed'):
            heap.insert({'name': js(e['u']) + '-' + js(e['v']), 'w': e['w'], 'e': i}, 'w')
    while len(T) < n - 1 and heap.size() > 0:
        x = heap.delete_min('w')
        e = edges[x['e']]
        ok = ds.union(e['u'], e['v'])
        if ok:
            T.append(x['e'])
            total += e['w']
        steps.append({'tree': T[:], 'consider': x['e'], 'accepted': ok, 'parent': ds.parent[:], 'total': total,
                      'msg': '取最小邊 (' + js(e['u']) + ',' + js(e['v']) + ') 成本 ' + js(e['w']) + (' → 不成環，加入' if ok else ' → 兩端已在同一集合，會成環，捨棄')})
    return {'tree': T, 'total': total, 'steps': steps, 'complete': len(T) == n - 1}


def prim_steps(n, edges, s):
    """Prim：從起點開始，每次加入離目前樹最近的頂點  O(n²)"""
    in_t, best, best_e, T, steps, total = [False] * n, [INF] * n, [-1] * n, [], [], 0
    adj = adjacency(n, edges)
    best[s] = 0
    for _ in range(n):
        u = -1
        for i in range(n):
            if not in_t[i] and (u == -1 or best[i] < best[u]):
                u = i
        if best[u] == INF:
            break
        in_t[u] = True
        if best_e[u] >= 0:
            T.append(best_e[u])
            total += edges[best_e[u]]['w']
        for a in adj[u]:
            if not in_t[a['v']] and a['w'] < best[a['v']]:
                best[a['v']] = a['w']
                best_e[a['v']] = a['e']
        if best_e[u] >= 0:
            e = edges[best_e[u]]
            msg = '加入頂點 ' + js(u) + '（經由邊 ' + js(e['u']) + '-' + js(e['v']) + '，成本 ' + js(e['w']) + '）'
        else:
            msg = '從頂點 ' + js(u) + ' 開始'
        steps.append({'tree': T[:], 'inTree': in_t[:], 'consider': best_e[u], 'accepted': True, 'total': total, 'cur': u, 'msg': msg})
    return {'tree': T, 'total': total, 'steps': steps, 'complete': len(T) == n - 1}


def sollin_steps(n, edges):
    """Sollin（Borůvka）：每個元件同時選最便宜的連出邊  O(e log n)"""
    ds, T, steps, total, rnd = DisjointSet(n), [], [], 0, 0
    while len(T) < n - 1:
        rnd += 1
        cheapest = {}
        for i, e in enumerate(edges):
            if e.get('closed'):
                continue
            a, b = ds.find(e['u']), ds.find(e['v'])
            if a == b:
                continue
            for c in (a, b):
                if c not in cheapest or e['w'] < edges[cheapest[c]]['w'] or (e['w'] == edges[cheapest[c]]['w'] and i < cheapest[c]):
                    cheapest[c] = i
        picks = []                                         # 依元件編號順序；兩個元件可能挑中同一條邊，只留一次
        for c in sorted(cheapest):
            if cheapest[c] not in picks:
                picks.append(cheapest[c])
        if not picks:
            break
        added = 0
        for p in picks:
            ed = edges[p]
            if ds.union(ed['u'], ed['v']):
                T.append(p)
                total += ed['w']
                added += 1
        steps.append({'tree': T[:], 'picks': picks, 'parent': ds.parent[:], 'total': total,
                      'msg': '第 ' + js(rnd) + ' 回合：每個元件選出最便宜的連出邊，共加入 ' + js(added) + ' 條'})
        if added == 0:
            break
    return {'tree': T, 'total': total, 'steps': steps, 'complete': len(T) == n - 1}
