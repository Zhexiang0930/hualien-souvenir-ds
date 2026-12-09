"""ds 套件：本系統所有資料結構與演算法（全部用 Python 手寫）

前端（瀏覽器）用的是 JavaScript 的名字（例如 insertionSortSteps），
這裡把它們對應到 Python 的函式（insertion_sort_steps），app.py 只允許呼叫這份清單裡的東西。
"""
from .structures import Stack, CircularQueue, MinHeap, BST, DisjointSet
from .sorting import insertion_sort_steps, binary_insertion_sort, array_address
from .matrix import dense_to_terms, simple_transpose_steps, fast_transpose_steps
from .recursion import hanoi_steps, maze_stack_steps, maze_bfs
from .trees import (assign_ids, preorder, inorder, postorder, levelorder, height, count_nodes, count_leaves,
                    is_full, is_perfect, is_complete, min_max_leaf, sum_up, build_in_pre, build_in_post, build_in_level,
                    infix_to_postfix_steps, postfix_to_tree, leftist_merge, leftist_insert, leftist_delete_min, ls_node)
from .selection import winner_tree_steps, loser_tree_steps
from .knapsack import knapsack01, knapsack_greedy
from .graph import adjacency, dfs_steps, bfs_steps, dijkstra_steps, dijkstra_heap, path_to, kruskal_steps, prim_steps, sollin_steps
from .benchmark import benchmark, random_graph
from .selftest import self_test

# 前端名稱 → Python 函式
FUNCTIONS = {
    'insertionSortSteps': insertion_sort_steps, 'binaryInsertionSort': binary_insertion_sort, 'arrayAddress': array_address,
    'denseToTerms': dense_to_terms, 'simpleTransposeSteps': simple_transpose_steps, 'fastTransposeSteps': fast_transpose_steps,
    'hanoiSteps': hanoi_steps, 'mazeStackSteps': maze_stack_steps, 'mazeBFS': maze_bfs,
    'assignIds': assign_ids, 'preorder': preorder, 'inorder': inorder, 'postorder': postorder, 'levelorder': levelorder,
    'height': height, 'countNodes': count_nodes, 'countLeaves': count_leaves,
    'isFull': is_full, 'isPerfect': is_perfect, 'isComplete': is_complete, 'minMaxLeaf': min_max_leaf, 'sumUp': sum_up,
    'buildInPre': build_in_pre, 'buildInPost': build_in_post, 'buildInLevel': build_in_level,
    'infixToPostfixSteps': infix_to_postfix_steps, 'postfixToTree': postfix_to_tree,
    'leftistMerge': leftist_merge, 'leftistInsert': leftist_insert, 'leftistDeleteMin': leftist_delete_min, 'lsNode': ls_node,
    'winnerTreeSteps': winner_tree_steps, 'loserTreeSteps': loser_tree_steps,
    'knapsack01': knapsack01, 'knapsackGreedy': knapsack_greedy,
    'adjacency': adjacency, 'dfsSteps': dfs_steps, 'bfsSteps': bfs_steps, 'dijkstraSteps': dijkstra_steps, 'dijkstraHeap': dijkstra_heap,
    'pathTo': path_to, 'kruskalSteps': kruskal_steps, 'primSteps': prim_steps, 'sollinSteps': sollin_steps,
    'benchmark': benchmark, 'randomGraph': random_graph, 'selfTest': self_test,
}

# 前端可以 new 的類別，以及方法名稱對照
CLASSES = {'Stack': Stack, 'CircularQueue': CircularQueue, 'MinHeap': MinHeap, 'BST': BST, 'DisjointSet': DisjointSet}
METHODS = {
    'isEmpty': 'is_empty', 'push': 'push', 'pop': 'pop', 'peek': 'peek', 'size': 'size', 'toArray': 'to_array',
    'isFull': 'is_full', 'addq': 'addq', 'deleteq': 'deleteq',
    'items': 'items', 'insert': 'insert', 'deleteMin': 'delete_min',
    'search': 'search', 'remove': 'remove', 'find': 'find', 'union': 'union',
}
