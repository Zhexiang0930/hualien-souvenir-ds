"""堆疊與遞迴的應用：河內之塔、老鼠走迷宮（堆疊回溯）、BFS 最短路徑（佇列）"""
from .common import clone, js
from .structures import Stack, CircularQueue


def hanoi_steps(n, names):
    """6. 河內之塔  T(n) = 2T(n-1) + 1 → O(2ⁿ)；三個棧板各自是一個 Stack"""
    pegs, steps, call_stack = [Stack(n), Stack(n), Stack(n)], [], []
    for d in range(n, 0, -1):
        pegs[0].push(d)

    def snap(msg, move=None):
        steps.append({'pegs': [p.to_array() for p in pegs], 'calls': call_stack[:], 'msg': msg, 'move': move})

    snap('初始：' + js(n) + ' 箱貨都疊在「' + names[0] + '」')

    def hanoi(k, frm, aux, to):
        call_stack.append('hanoi(' + js(k) + ', ' + names[frm] + '→' + names[to] + ')')
        if k == 1:
            disk = pegs[frm].pop()
            pegs[to].push(disk)
            snap('搬移貨箱 ' + js(disk) + '：' + names[frm] + ' → ' + names[to], {'disk': disk, 'from': frm, 'to': to})
        else:
            hanoi(k - 1, frm, to, aux)
            disk = pegs[frm].pop()
            pegs[to].push(disk)
            snap('搬移貨箱 ' + js(disk) + '：' + names[frm] + ' → ' + names[to], {'disk': disk, 'from': frm, 'to': to})
            hanoi(k - 1, aux, frm, to)
        call_stack.pop()

    hanoi(n, 0, 1, 2)
    snap('完成！共移動 ' + js(2 ** n - 1) + ' 次 = 2^' + js(n) + ' − 1')
    return steps


MOVES8 = [(-1, 0, 'N'), (-1, 1, 'NE'), (0, 1, 'E'), (1, 1, 'SE'), (1, 0, 'S'), (1, -1, 'SW'), (0, -1, 'W'), (-1, -1, 'NW')]


def _moves(dirs):
    return [MOVES8[0], MOVES8[2], MOVES8[4], MOVES8[6]] if dirs == 4 else MOVES8


def _corner_ok(maze, r, c, mv):
    """不可切角：斜走時，旁邊兩格都要是空地（機器人不能從兩個倒下的貨架夾縫斜穿過去）"""
    if mv[0] == 0 or mv[1] == 0:
        return True
    return maze[r + mv[0]][c] == 0 and maze[r][c + mv[1]] == 0


def maze_stack_steps(maze, start, end, dirs=8):
    """7. 老鼠走迷宮（堆疊回溯）  O(m·n)"""
    nocut = dirs == 'safe'                         # 'safe'：8 方向但不可切角
    moves = _moves(dirs or 8)
    m, n = len(maze), len(maze[0])
    mark = [[0] * n for _ in range(m)]
    steps, stack, found = [], Stack(16), False

    def ok(x, y):
        return 0 <= x < m and 0 <= y < n and maze[x][y] == 0 and not mark[x][y]

    def cells():
        return [[e['r'], e['c']] for e in stack.to_array()]

    mark[start[0]][start[1]] = 1
    stack.push({'r': start[0], 'c': start[1], 'd': 0})
    steps.append({'stack': cells(), 'cur': list(start), 'visited': clone(mark), 'msg': '從入口 (' + js(start) + ') 出發，入口推入堆疊'})
    r = c = 0
    while not stack.is_empty() and not found:
        pos = stack.pop()
        r, c, d = pos['r'], pos['c'], pos['d']
        while d < len(moves) and not found:
            g, h = r + moves[d][0], c + moves[d][1]
            if 0 <= g < m and 0 <= h < n and nocut and not _corner_ok(maze, r, c, moves[d]):
                d += 1
                continue
            if g == end[0] and h == end[1] and maze[g][h] == 0:
                stack.push({'r': r, 'c': c, 'd': d + 1})
                stack.push({'r': g, 'c': h, 'd': 0})
                found = True
                steps.append({'stack': cells(), 'cur': [g, h], 'visited': clone(mark), 'found': True, 'msg': '抵達出口 (' + js(g) + ',' + js(h) + ')！'})
            elif ok(g, h):
                mark[g][h] = 1
                stack.push({'r': r, 'c': c, 'd': d + 1})
                dir_name = moves[d][2]
                r, c, d = g, h, 0
                steps.append({'stack': cells() + [[r, c]], 'cur': [r, c], 'visited': clone(mark), 'msg': '往 ' + dir_name + ' 方向前進到 (' + js(r) + ',' + js(c) + ')，上一格推入堆疊'})
            else:
                d += 1
        if not found:
            steps.append({'stack': cells(), 'cur': [r, c], 'visited': clone(mark), 'back': True, 'msg': '(' + js(r) + ',' + js(c) + ') 走不通 → pop 堆疊回溯'})
    path = cells() if found else []
    if not found:
        steps.append({'stack': [], 'cur': None, 'visited': clone(mark), 'msg': '堆疊已空，找不到路徑'})
    return {'steps': steps, 'path': path, 'found': found}


def maze_bfs(maze, start, end, dirs=8):
    """BFS 最短路徑（用環狀佇列），第一次碰到出口就是最短"""
    nocut = dirs == 'safe'
    moves = _moves(dirs)
    m, n = len(maze), len(maze[0])
    prev = [[None] * n for _ in range(m)]
    seen = [[0] * n for _ in range(m)]
    steps = []
    q = CircularQueue(m * n + 1)
    q.addq(list(start))
    seen[start[0]][start[1]] = 1
    while not q.is_empty():
        p = q.deleteq()
        steps.append({'cur': p, 'visited': clone(seen), 'queue': clone(q.to_array()), 'msg': '從佇列取出 (' + js(p) + ')，把相鄰未走過的格子加入佇列'})
        if p[0] == end[0] and p[1] == end[1]:
            break
        for mv in moves:
            g, h = p[0] + mv[0], p[1] + mv[1]
            if 0 <= g < m and 0 <= h < n and maze[g][h] == 0 and not seen[g][h] and (not nocut or _corner_ok(maze, p[0], p[1], mv)):
                seen[g][h] = 1
                prev[g][h] = p
                q.addq([g, h])
    path, cur = [], list(end)
    if seen[end[0]][end[1]]:
        while cur:
            path.append(cur)
            cur = prev[cur[0]][cur[1]]
    rev = [path[i] for i in range(len(path) - 1, -1, -1)]
    steps.append({'cur': None, 'visited': clone(seen), 'queue': [], 'path': rev, 'done': True,
                  'msg': ('BFS 找到最短路徑，共 ' + js(len(rev) - 1) + ' 步') if rev else 'BFS 找不到路徑'})
    return {'steps': steps, 'path': rev}
