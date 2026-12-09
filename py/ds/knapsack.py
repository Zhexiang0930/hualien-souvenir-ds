"""13. 貨車載重問題（0/1 背包，動態規劃）  O(n·W)；對照組：貪婪法"""
from .common import js_round


def knapsack01(items, capacity, unit=10):
    unit = unit or 10
    n, W = len(items), capacity // unit
    dp = [[0] * (W + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        wi, vi = js_round(items[i - 1]['weight'] / unit), items[i - 1]['value']
        for w in range(W + 1):
            dp[i][w] = dp[i - 1][w]
            if wi <= w and dp[i - 1][w - wi] + vi > dp[i][w]:
                dp[i][w] = dp[i - 1][w - wi] + vi       # dp[i][w] = max(不選, 選)
    chosen, trace, cw = [], [], W                     # 從 dp[n][W] 回溯
    for i in range(n, 0, -1):
        if dp[i][cw] != dp[i - 1][cw]:
            chosen.append(i - 1)
            trace.append([i, cw])
            cw -= js_round(items[i - 1]['weight'] / unit)
        else:
            trace.append([i, cw])
    total_w = 0
    for i in chosen:
        total_w += items[i]['weight']
    return {'dp': dp, 'W': W, 'unit': unit, 'chosen': chosen, 'trace': trace, 'best': dp[n][W], 'totalWeight': total_w}


def knapsack_greedy(items, capacity):
    """依「每公斤價值」由高到低（插入排序），能裝就裝；不保證最佳"""
    idx = list(range(len(items)))
    for i in range(1, len(idx)):
        x, j = idx[i], i - 1
        rx = items[x]['value'] / items[x]['weight']
        while j >= 0 and items[idx[j]]['value'] / items[idx[j]]['weight'] < rx:
            idx[j + 1] = idx[j]
            j -= 1
        idx[j + 1] = x
    left, chosen, val = capacity, [], 0
    for i in idx:
        if items[i]['weight'] <= left:
            chosen.append(i)
            left -= items[i]['weight']
            val += items[i]['value']
    return {'chosen': chosen, 'best': val}
