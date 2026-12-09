"""簡單的自我檢查：python test_ds.py（全部通過代表 ds 套件的演算法結果正確）"""
import unittest
import ds
import data


class TestDS(unittest.TestCase):
    def test_stack_queue(self):
        s = ds.Stack(2)
        for x in [1, 2, 3]:
            s.push(x)
        self.assertEqual(s.pop(), 3)
        self.assertEqual(s.to_array(), [1, 2])
        q = ds.CircularQueue(4)
        for x in [1, 2, 3]:
            q.addq(x)
        self.assertTrue(q.is_full())
        self.assertEqual(q.deleteq(), 1)

    def test_sort(self):
        r = ds.insertion_sort_steps(data.PRODUCTS, 'weight', True)
        w = [p['weight'] for p in r['sorted']]
        self.assertTrue(all(w[i] <= w[i + 1] for i in range(len(w) - 1)))

    def test_transpose(self):
        terms = [{'row': t[0], 'col': t[1], 'value': t[2]} for t in data.ORDER_TERMS]
        a = ds.simple_transpose_steps(8, 10, terms)['result']
        b = ds.fast_transpose_steps(8, 10, terms)['result']
        self.assertEqual(a, b)

    def test_hanoi(self):
        self.assertEqual(len(ds.hanoi_steps(5, ['A', 'B', 'C'])), 2 ** 5 - 1 + 2)

    def test_maze(self):
        maze = [[int(c) for c in row] for row in data.MAZE_MAP]
        end = [len(maze) - 1, len(maze[0]) - 1]
        self.assertTrue(ds.maze_stack_steps(maze, [0, 0], end, 8)['found'])
        self.assertEqual(len(ds.maze_bfs(maze, [0, 0], end, 8)['path']) - 1, 20)

    def test_tree(self):
        t = data.default_zone_tree()
        ds.assign_ids(t)
        self.assertEqual(ds.sum_up(t), 243)
        self.assertTrue(ds.is_full(t))
        self.assertFalse(ds.is_complete(t))
        ino = [n['label'] for n in ds.inorder(t)]
        pre = [n['label'] for n in ds.preorder(t)]
        self.assertEqual([n['label'] for n in ds.postorder(ds.build_in_pre(ino, pre))], [n['label'] for n in ds.postorder(t)])

    def test_bst_heap(self):
        b = ds.BST()
        for p in data.PRODUCTS:
            b.insert(p['id'], p)
        self.assertEqual([n['key'] for n in ds.inorder(b.root)], sorted(p['id'] for p in data.PRODUCTS))
        h = ds.MinHeap()
        for j in data.JOBS_NORTH + data.JOBS_SOUTH:
            h.insert(j, 'priority')
        self.assertEqual([h.delete_min('priority')['priority'] for _ in range(8)], [1, 2, 3, 4, 5, 6, 8, 9])

    def test_knapsack(self):
        self.assertEqual(ds.knapsack01(data.PRODUCTS, 150, 10)['best'], 36300)
        self.assertEqual(ds.knapsack_greedy(data.PRODUCTS, 150)['best'], 33200)

    def test_graph(self):
        roads = data.ROADS
        k, p, s = ds.kruskal_steps(9, roads), ds.prim_steps(9, roads, 0), ds.sollin_steps(9, roads)
        self.assertEqual(k['total'], 51)
        self.assertEqual(p['total'], 51)
        self.assertEqual(s['total'], 51)
        self.assertEqual(ds.dijkstra_steps(9, roads, 0)['dist'], ds.dijkstra_heap(9, roads, 0)['dist'])


if __name__ == '__main__':
    unittest.main(verbosity=2)
