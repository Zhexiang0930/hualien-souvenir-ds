"""8. 二元樹：走訪、型態判斷、最大最小、重建、算式表示式；11. 左傾樹 Leftist Tree
節點格式：{'label', 'value', 'left', 'right', 'id'}（dict，直接轉成 JSON 給前端畫圖）"""
from .common import next_id, js
from .structures import Stack, CircularQueue


def _l(t):
    return t.get('left') if t else None


def _r(t):
    return t.get('right') if t else None


def assign_ids(node):
    if not node:
        return
    node['id'] = next_id()
    assign_ids(_l(node))
    assign_ids(_r(node))


def preorder(t, out=None):
    out = [] if out is None else out
    if t:
        out.append(t)
        preorder(_l(t), out)
        preorder(_r(t), out)
    return out


def inorder(t, out=None):
    out = [] if out is None else out
    if t:
        inorder(_l(t), out)
        out.append(t)
        inorder(_r(t), out)
    return out


def postorder(t, out=None):
    out = [] if out is None else out
    if t:
        postorder(_l(t), out)
        postorder(_r(t), out)
        out.append(t)
    return out


def levelorder(t):
    """層序走訪：用佇列一層一層由左到右"""
    out = []
    if not t:
        return out
    q = CircularQueue(count_nodes(t) + 1)          # 容量依節點數決定，樹再大也不會溢位
    q.addq(t)
    while not q.is_empty():
        x = q.deleteq()
        out.append(x)
        if _l(x):
            q.addq(_l(x))
        if _r(x):
            q.addq(_r(x))
    return out


def height(t):
    if not t:
        return 0
    a, b = height(_l(t)), height(_r(t))
    return 1 + (a if a > b else b)


def count_nodes(t):
    return 1 + count_nodes(_l(t)) + count_nodes(_r(t)) if t else 0


def count_leaves(t):
    if not t:
        return 0
    if not _l(t) and not _r(t):
        return 1
    return count_leaves(_l(t)) + count_leaves(_r(t))


def is_full(t):
    """完滿二元樹：每個節點都有 0 或 2 個子節點"""
    if not t:
        return True
    if (_l(t) is None) != (_r(t) is None):
        return False
    return is_full(_l(t)) and is_full(_r(t))


def is_perfect(t):
    return count_nodes(t) == 2 ** height(t) - 1


def is_complete(t):
    """完全二元樹：層序走訪遇到第一個空位後，不可再出現節點"""
    if not t:
        return True
    q, seen_null = CircularQueue(2 * count_nodes(t) + 2), False   # 空位也會進佇列：最多 2n+1 個
    q.addq(t)
    while not q.is_empty():
        x = q.deleteq()
        if x is None:
            seen_null = True
            continue
        if seen_null:
            return False
        q.addq(_l(x))
        q.addq(_r(x))
    return True


def min_max_leaf(t):
    """葉節點（實際據點）產值的最小值與最大值：遞迴 O(n)"""
    if not t:
        return None
    if not _l(t) and not _r(t):
        return {'min': t, 'max': t}
    a, b = min_max_leaf(_l(t)), min_max_leaf(_r(t))
    if not a:
        return b
    if not b:
        return a
    return {'min': a['min'] if a['min']['value'] <= b['min']['value'] else b['min'],
            'max': a['max'] if a['max']['value'] >= b['max']['value'] else b['max']}


def sum_up(t):
    """內部節點的值 = 子樹總和（後序走訪計算）"""
    if not t:
        return 0
    if not _l(t) and not _r(t):
        return t.get('value') or 0
    t['value'] = sum_up(_l(t)) + sum_up(_r(t))
    return t['value']


def _make_node(label):
    return {'label': label, 'value': None, 'left': None, 'right': None, 'id': next_id()}


def _index_of(arr, x, lo, hi):
    for i in range(lo, hi + 1):
        if arr[i] == x:
            return i
    return -1


def _check_same(a, b):
    if len(a) != len(b):
        raise ValueError('兩個序列長度不同')
    s = {}
    for x in a:
        if x in s:
            raise ValueError('節點名稱不可重複：' + x)
        s[x] = 1
    for x in b:
        if x not in s:
            raise ValueError('兩個序列的節點不一致：' + x)


def build_in_pre(ino, pre):
    """由 Inorder + Preorder 重建唯一二元樹"""
    _check_same(ino, pre)
    p = [0]

    def build(lo, hi):
        if lo > hi:
            return None
        node = _make_node(pre[p[0]])
        p[0] += 1
        k = _index_of(ino, node['label'], lo, hi)
        if k < 0:
            raise ValueError('序列無法對應到唯一二元樹')
        node['left'] = build(lo, k - 1)
        node['right'] = build(k + 1, hi)
        return node
    return build(0, len(ino) - 1)


def build_in_post(ino, post):
    """由 Inorder + Postorder 重建（從後序尾端取根，先建右子樹）"""
    _check_same(ino, post)
    p = [len(post) - 1]

    def build(lo, hi):
        if lo > hi:
            return None
        node = _make_node(post[p[0]])
        p[0] -= 1
        k = _index_of(ino, node['label'], lo, hi)
        if k < 0:
            raise ValueError('序列無法對應到唯一二元樹')
        node['right'] = build(k + 1, hi)
        node['left'] = build(lo, k - 1)
        return node
    return build(0, len(ino) - 1)


def build_in_level(ino, level):
    """由 Inorder + Level order 重建"""
    _check_same(ino, level)

    def build(in_sub, lvl):
        if not in_sub:
            return None
        root_label = None
        for x in lvl:
            if _index_of(in_sub, x, 0, len(in_sub) - 1) >= 0:
                root_label = x
                break
        node = _make_node(root_label)
        k = _index_of(in_sub, root_label, 0, len(in_sub) - 1)
        node['left'] = build(in_sub[:k], lvl)
        node['right'] = build(in_sub[k + 1:], lvl)
        return node
    return build(list(ino), level)


# ---- 算式表示式：中序 → 後序（堆疊），再建成運算式樹 ----
PREC = {'+': 1, '-': 1, '*': 2, '/': 2}


def _tokenize(expr):
    out, i = [], 0
    while i < len(expr):
        ch = expr[i]
        if ch == ' ':
            i += 1
            continue
        if ch in '+-*/()':
            out.append(ch)
            i += 1
            continue
        s = ''
        while i < len(expr) and expr[i] not in '+-*/() ':
            s += expr[i]
            i += 1
        out.append(s)
    return out


def infix_to_postfix_steps(expr):
    tokens, st, out, steps = _tokenize(expr), Stack(8), [], []
    for t in tokens:
        if t == '(':
            st.push(t)
        elif t == ')':
            while not st.is_empty() and st.peek() != '(':
                out.append(st.pop())
            if st.is_empty():
                raise ValueError('括號不成對')
            st.pop()
        elif t in PREC:
            while not st.is_empty() and st.peek() != '(' and PREC[st.peek()] >= PREC[t]:
                out.append(st.pop())
            st.push(t)
        else:
            out.append(t)
        steps.append({'token': t, 'stack': st.to_array(), 'out': out[:]})
    while not st.is_empty():
        x = st.pop()
        if x == '(':
            raise ValueError('括號不成對')
        out.append(x)
    steps.append({'token': '結束', 'stack': [], 'out': out[:]})
    return {'postfix': out, 'steps': steps}


def postfix_to_tree(post):
    st = Stack(8)
    for tok in post:
        n = _make_node(tok)
        if tok in PREC:
            if st.size() < 2:
                raise ValueError('算式不完整')
            n['right'] = st.pop()
            n['left'] = st.pop()
        st.push(n)
    if st.size() != 1:
        raise ValueError('算式不完整')
    return st.pop()


# ---- 11. 左傾樹 Leftist Tree（最小）  merge：O(log n) ----
# s(x) = 到外部節點的最短距離，要求 s(left) ≥ s(right)
def ls_node(item):
    return {'item': item, 'label': js(item['name']) + '\n' + js(item['priority']), 'left': None, 'right': None, 's': 1, 'id': next_id()}


def leftist_merge(a, b, log=None):
    if not a:
        return b
    if not b:
        return a
    if b['item']['priority'] < a['item']['priority']:
        a, b = b, a
    if log is not None:
        log.append('比較根：' + js(a['item']['name']) + '(' + js(a['item']['priority']) + ') 較小，保留為根，把另一棵與它的右子樹合併')
    a['right'] = leftist_merge(a['right'], b, log)
    sl = a['left']['s'] if a['left'] else 0
    sr = a['right']['s'] if a['right'] else 0
    if sl < sr:
        a['left'], a['right'] = a['right'], a['left']
        if log is not None:
            log.append('節點 ' + js(a['item']['name']) + '：s(左)=' + js(sl) + ' < s(右)=' + js(sr) + ' → 左右子樹交換')
    a['s'] = 1 + (a['right']['s'] if a['right'] else 0)
    return a


def leftist_insert(root, item, log=None):
    return leftist_merge(root, ls_node(item), log)


def leftist_delete_min(root, log=None):
    if not root:
        return {'root': None, 'min': None}
    return {'min': root['item'], 'root': leftist_merge(root['left'], root['right'], log)}
