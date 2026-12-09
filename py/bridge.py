"""bridge.py — 瀏覽器（JavaScript）與 Python 之間的橋樑

GitHub Pages 只能放靜態檔案，沒有 Python 伺服器。所以用 Pyodide（編譯成 WebAssembly 的 Python）
直接在瀏覽器裡執行 ds/ 與 data.py。JavaScript 每次按按鈕，就呼叫這裡的 handle()：

  handle('/api/data',   '{}')                                  → 共用資料
  handle('/api/call',   '{"fn": "mazeBFS", "args": [...]}')    → 呼叫演算法函式
  handle('/api/new',    '{"cls": "Stack", "args": [4]}')       → 建立資料結構物件，回傳狀態
  handle('/api/method', '{"cls": ..., "state": ..., "method": "push", "args": [...]}') → 呼叫物件方法

輸入輸出都是 JSON 字串（和 Python 伺服器版的 API 格式完全相同）。
"""
import json
import time

import ds
import data

INF_TOKEN = '__INF__'     # JSON 沒有 Infinity，用這個字串代表 ∞


def to_json(o):
    if isinstance(o, float) and o == float('inf'):
        return INF_TOKEN
    if isinstance(o, dict):
        return {k: to_json(v) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [to_json(v) for v in o]
    return o


def from_json(o):
    if o == INF_TOKEN:
        return float('inf')
    if isinstance(o, dict):
        return {k: from_json(v) for k, v in o.items()}
    if isinstance(o, list):
        return [from_json(v) for v in o]
    return o


def make_obj(cls_name, state):
    cls = ds.CLASSES[cls_name]
    obj = cls.__new__(cls)
    obj.__dict__.update(state)
    return obj


def dispatch(path, body):
    if path == '/api/data':
        return data.all_data()
    if path == '/api/call':
        fn = ds.FUNCTIONS.get(body.get('fn'))
        if fn is None:
            raise ValueError('沒有這個函式：' + str(body.get('fn')))
        args = from_json(body.get('args', []))
        return {'result': fn(*args), 'args': args}
    if path == '/api/new':
        cls = ds.CLASSES.get(body.get('cls'))
        if cls is None:
            raise ValueError('沒有這個類別：' + str(body.get('cls')))
        return {'state': vars(cls(*from_json(body.get('args', []))))}
    if path == '/api/method':
        if body.get('cls') not in ds.CLASSES or body.get('method') not in ds.METHODS:
            raise ValueError('不允許的呼叫')
        obj = make_obj(body['cls'], from_json(body.get('state', {})))
        args = from_json(body.get('args', []))
        result = getattr(obj, ds.METHODS[body['method']])(*args)
        return {'result': result, 'state': vars(obj), 'args': args}
    raise ValueError('未知的 API：' + path)


def handle(path, body_json):
    t0 = time.perf_counter()
    try:
        out = dispatch(path, json.loads(body_json or '{}') or {})
        if path != '/api/data':
            out['ms'] = round((time.perf_counter() - t0) * 1000, 2)
        return json.dumps(to_json(out), ensure_ascii=False)
    except Exception as e:     # 演算法丟出的錯誤（例如括號不成對）原樣傳回前端顯示
        return json.dumps({'error': str(e), 'status': 400}, ensure_ascii=False)
