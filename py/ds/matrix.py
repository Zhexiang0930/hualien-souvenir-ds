"""5. 稀疏矩陣（三元組 <row, col, value>）：一般轉置 O(cols·terms)、快速轉置 O(cols + terms)"""
from .common import clone, js


def dense_to_terms(dense):
    terms = []
    for r in range(len(dense)):
        for c in range(len(dense[r])):
            if dense[r][c] != 0:
                terms.append({'row': r, 'col': c, 'value': dense[r][c]})
    return terms


def simple_transpose_steps(rows, cols, terms):
    b, steps, ops = [], [], 0
    for c in range(cols):                       # 每一行都掃過全部非零項
        for i in range(len(terms)):
            ops += 1
            if terms[i]['col'] == c:
                b.append({'row': terms[i]['col'], 'col': terms[i]['row'], 'value': terms[i]['value']})
                steps.append({'b': clone(b), 'scan': i, 'col': c, 'msg': '掃描第 ' + js(c) + ' 行：a[' + js(i) + '] 行號相符 → 放入 b[' + js(len(b) - 1) + ']'})
    steps.append({'b': clone(b), 'scan': -1, 'col': -1, 'done': True,
                  'msg': '一般轉置完成，共檢查 ' + js(ops) + ' 次（cols × terms = ' + js(cols) + '×' + js(len(terms)) + '）'})
    return {'result': b, 'steps': steps, 'ops': ops}


def fast_transpose_steps(rows, cols, terms):
    row_terms, starting_pos, b, steps, ops = [0] * cols, [0] * cols, [None] * len(terms), [], 0
    for t in terms:                             # 每一行有幾個非零項
        row_terms[t['col']] += 1
        ops += 1
    for i in range(1, cols):                    # 每一行在 b 的起始位置
        starting_pos[i] = starting_pos[i - 1] + row_terms[i - 1]
        ops += 1
    steps.append({'b': clone(b), 'rowTerms': row_terms[:], 'startingPos': starting_pos[:], 'scan': -1,
                  'msg': '先算每一行有幾個非零項 rowTerms，再算出起始位置 startingPos'})
    pos = starting_pos[:]
    for i, t in enumerate(terms):               # 直接放到正確位置
        j = pos[t['col']]
        pos[t['col']] += 1
        b[j] = {'row': t['col'], 'col': t['row'], 'value': t['value']}
        ops += 1
        steps.append({'b': clone(b), 'rowTerms': row_terms[:], 'startingPos': pos[:], 'scan': i,
                      'msg': 'a[' + js(i) + '] (' + js(t['row']) + ',' + js(t['col']) + ') 直接放到 b[' + js(j) + ']'})
    steps.append({'b': clone(b), 'rowTerms': row_terms[:], 'startingPos': pos[:], 'scan': -1, 'done': True,
                  'msg': '快速轉置完成，共 ' + js(ops) + ' 次操作（cols + terms 等級）'})
    return {'result': b, 'steps': steps, 'ops': ops}
