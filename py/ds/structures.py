"""基本資料結構：Stack、環狀佇列、Min Heap、二元搜尋樹、Disjoint Set（全部手寫，不用 list.sort / heapq）"""
from .common import clone, next_id, js


class Stack:
    """1. 堆疊（陣列實作）  push / pop：O(1)，滿了就把陣列加倍"""

    def __init__(self, capacity=8):
        self.data = [None] * (capacity or 8)
        self.top = -1

    def is_empty(self):
        return self.top == -1

    def push(self, x):
        if self.top + 1 == len(self.data):          # 滿了 → 容量加倍（陣列倍增）
            bigger = [None] * (len(self.data) * 2)
            for i in range(self.top + 1):
                bigger[i] = self.data[i]
            self.data = bigger
        self.top += 1
        self.data[self.top] = x

    def pop(self):
        if self.is_empty():
            raise ValueError('Stack is empty')
        x = self.data[self.top]
        self.data[self.top] = None
        self.top -= 1
        return x

    def peek(self):
        return None if self.is_empty() else self.data[self.top]

    def size(self):
        return self.top + 1

    def to_array(self):
        return [self.data[i] for i in range(self.top + 1)]


class CircularQueue:
    """2. 環狀佇列  addq / deleteq：O(1)；front 指向第一個元素的前一格，rear 指向最後一個元素"""

    def __init__(self, capacity=8):
        self.capacity = capacity or 8
        self.data = [None] * self.capacity
        self.front = 0
        self.rear = 0

    def is_empty(self):
        return self.front == self.rear

    def is_full(self):
        return (self.rear + 1) % self.capacity == self.front

    def addq(self, x):
        if self.is_full():
            raise ValueError('Queue is full')
        self.rear = (self.rear + 1) % self.capacity
        self.data[self.rear] = x

    def deleteq(self):
        if self.is_empty():
            raise ValueError('Queue is empty')
        self.front = (self.front + 1) % self.capacity
        x = self.data[self.front]
        self.data[self.front] = None
        return x

    def size(self):
        return (self.rear - self.front + self.capacity) % self.capacity

    def to_array(self):
        a, i = [], self.front
        while i != self.rear:
            i = (i + 1) % self.capacity
            a.append(self.data[i])
        return a


class MinHeap:
    """10. 最小堆積（優先佇列）  insert / delete_min：O(log n)
    陣列從索引 1 開始：parent = i // 2，children = 2i, 2i+1"""

    def __init__(self):
        self.h = [None]
        self.n = 0
        self.ops = 0                                           # 實際比較次數（效能分析用）

    def size(self):
        return self.n

    def items(self):
        return self.h[1:self.n + 1]

    def insert(self, item, key, log=None):
        self.n += 1
        i = self.n
        if len(self.h) <= i:
            self.h.append(None)
        self.h[i] = item
        if log is not None:
            log.append({'heap': clone(self.items()), 'hl': [i], 'msg': '把 ' + js(item['name']) + '(' + js(item[key]) + ') 放到陣列尾端 [' + js(i) + ']'})
        while i > 1:                                           # bubble up
            self.ops += 1
            if self.h[i >> 1][key] <= item[key]:
                break
            p = i >> 1
            self.h[i] = self.h[p]
            self.h[p] = item
            if log is not None:
                log.append({'heap': clone(self.items()), 'hl': [p, i], 'msg': '比父節點 [' + js(p) + '] 小 → 往上交換（bubble up）'})
            i = p

    def delete_min(self, key, log=None):
        if self.n == 0:
            return None
        mn, last = self.h[1], self.h[self.n]
        self.n -= 1
        del self.h[self.n + 1:]
        if self.n == 0:
            if log is not None:
                log.append({'heap': [], 'hl': [], 'msg': '取出 ' + js(mn['name']) + '，堆積已空'})
            return mn
        i = 1
        self.h[1] = last
        if log is not None:
            log.append({'heap': clone(self.items()), 'hl': [1], 'msg': '取出根 ' + js(mn['name']) + '，把最後一個元素 ' + js(last['name']) + ' 移到根'})
        while True:                                            # trickle down
            c = i * 2
            if c > self.n:
                break
            if c + 1 <= self.n:
                self.ops += 1
                if self.h[c + 1][key] < self.h[c][key]:
                    c += 1
            self.ops += 1
            if self.h[c][key] >= last[key]:
                break
            self.h[i] = self.h[c]
            self.h[c] = last
            if log is not None:
                log.append({'heap': clone(self.items()), 'hl': [i, c], 'msg': '與較小的子節點 [' + js(c) + '] 交換（trickle down）'})
            i = c
        return mn


class BST:
    """9. 二元搜尋樹  平均 O(log n)，最差 O(n)。節點用 dict 表示，方便直接傳給前端畫圖"""

    def __init__(self):
        self.root = None

    def insert(self, key, data=None):
        path = []
        node = {'label': js(key), 'key': key, 'data': data, 'left': None, 'right': None, 'id': next_id()}
        if self.root is None:
            self.root = node
            return {'path': path, 'node': node}
        cur = self.root
        while True:
            path.append(cur)
            if key == cur['key']:
                return {'path': path, 'duplicate': True}
            if key < cur['key']:
                if cur['left'] is None:
                    cur['left'] = node
                    break
                cur = cur['left']
            else:
                if cur['right'] is None:
                    cur['right'] = node
                    break
                cur = cur['right']
        return {'path': path, 'node': node}

    def search(self, key):
        path, cur = [], self.root
        while cur is not None:
            path.append(cur)
            if key == cur['key']:
                return {'path': path, 'found': cur}
            cur = cur['left'] if key < cur['key'] else cur['right']
        return {'path': path, 'found': None}

    def remove(self, key):
        parent, cur, path = None, self.root, []
        while cur is not None and cur['key'] != key:
            path.append(cur)
            parent = cur
            cur = cur['left'] if key < cur['key'] else cur['right']
        if cur is None:
            return {'path': path, 'removed': None}
        path.append(cur)
        removed = {'key': cur['key'], 'data': cur['data']}
        if cur['left'] is not None and cur['right'] is not None:   # 兩個子節點：用右子樹最小（中序後繼）取代
            sp, s = cur, cur['right']
            while s['left'] is not None:
                sp, s = s, s['left']
            cur['key'], cur['data'], cur['label'] = s['key'], s['data'], s['label']
            if sp is cur:
                sp['right'] = s['right']
            else:
                sp['left'] = s['right']
            how = '有兩個子節點 → 以右子樹最小值 ' + js(s['key']) + ' 取代'
        else:
            child = cur['left'] if cur['left'] is not None else cur['right']
            if parent is None:
                self.root = child
            elif parent['left'] is cur:
                parent['left'] = child
            else:
                parent['right'] = child
            how = '只有一個子節點 → 子節點接上來' if child is not None else '是葉節點 → 直接刪除'
        return {'path': path, 'removed': removed, 'how': how}


class DisjointSet:
    """14. 不相交集合（加權合併 + 路徑壓縮）；parent[i] < 0 表示 i 是根，|parent[i]| = 集合大小"""

    def __init__(self, n):
        self.parent = [-1] * n

    def find(self, i):
        r = i
        while self.parent[r] >= 0:
            r = self.parent[r]
        while i != r:                                  # collapsing rule
            nxt = self.parent[i]
            self.parent[i] = r
            i = nxt
        return r

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        tmp = self.parent[ra] + self.parent[rb]
        if self.parent[ra] > self.parent[rb]:          # ra 的集合較小
            self.parent[ra] = rb
            self.parent[rb] = tmp
        else:
            self.parent[rb] = ra
            self.parent[ra] = tmp
        return True
