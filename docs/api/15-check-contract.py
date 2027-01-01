"""Kiểm tra tĩnh contract NT Store. Chạy python docs/api/15-check-contract.py với PyYAML và jsonschema 4."""
from pathlib import Path
import re
import yaml
from jsonschema import Draft202012Validator as Validator, FormatChecker

class StrictLoader(yaml.SafeLoader):
    def construct_mapping(self, node, deep=False):
        result = super().construct_mapping(node, deep)
        if len(node.value) != len(result):
            raise ValueError(f"Duplicate key near line {node.start_mark.line + 1}")
        return result

if not __debug__:
    raise RuntimeError("Run without -O so assertions are active")
source = Path(__file__).with_name("15-tickets.openapi.yaml")
api = yaml.load(source.read_text(encoding="utf-8"), Loader=StrictLoader)
assert api["openapi"] == "3.1.1"
schemas = api["components"]["schemas"]
checks = FormatChecker()
ops = {}
samples = 0
rejected = 0

def resolve(node):
    if "$ref" not in node:
        return node
    ref = node["$ref"]
    assert ref.startswith("#/components/"), ref
    result = api
    for part in ref[2:].split("/"):
        result = result[part]
    return result

def validate_schema(schema):
    return Validator({"components": api["components"], **schema}, format_checker=checks)

def walk(node):
    global samples
    if isinstance(node, list):
        for child in node:
            walk(child)
    if not isinstance(node, dict):
        return
    resolve(node)
    if "schema" in node:
        schema = node["schema"]
        Validator.check_schema(schema)
        validator = validate_schema(schema)
        fixtures = [entry["value"] for entry in node.get("examples", {}).values()]
        if "example" in node:
            fixtures.append(node["example"])
        for value in fixtures:
            validator.validate(value)
            samples += 1
    for child in node.values():
        walk(child)

def reject(schema, data):
    global rejected
    assert not validate_schema(schema).is_valid(data), data
    rejected += 1

def response(name, status):
    return resolve(ops[name]["responses"][str(status)])

def media(name, status):
    return response(name, status)["content"]["application/json"]

def body(name):
    return ops[name]["requestBody"]["content"]["application/json"]

for schema in schemas.values():
    Validator.check_schema(schema)
walk(api)
for path, methods in api["paths"].items():
    for method, operation in methods.items():
        assert method in {"get", "post", "put", "patch", "delete"}
        name = operation["operationId"]
        assert name not in ops
        ops[name] = operation
        role = operation["x-role"]
        assert role in {"PUBLIC", "ADMIN", "CUSTOMER", "AUTHENTICATED"}
        assert ("/admin/" in path) == (role == "ADMIN"), name
        scheme = "refreshCookie" if name in {"refreshSession", "logout"} else "accessJwt"
        assert operation["security"] == ([] if role == "PUBLIC" else [{scheme: []}])
        if role != "PUBLIC":
            assert "401" in operation["responses"]
        if role in {"ADMIN", "CUSTOMER"}:
            assert "403" in operation["responses"]
        params = [resolve(p) for p in operation.get("parameters", [])]
        guards = [p for p in params if p["name"] == "X-NT-Request"]
        if method == "get":
            assert not guards
        else:
            assert len(guards) == 1 and guards[0]["required"] and guards[0]["in"] == "header"
            assert guards[0]["schema"]["const"] == "1"
            validate_schema(media(name, 403)["schema"]).validate({"code": "CSRF_REJECTED"})
            if role in {"ADMIN", "CUSTOMER"}:
                validate_schema(media(name, 403)["schema"]).validate({"code": role + "_REQUIRED"})
        assert set(re.findall(r"{(\w+)}", path)) == {
            item["name"] for item in params if item["in"] == "path" and item["required"]
        }
        assert any(key.startswith("2") for key in operation["responses"])
        if "requestBody" in operation:
            assert operation["requestBody"]["required"]
            assert "422" in operation["responses"]

assert {op["x-uc"] for op in ops.values()} == {f"UC-{i:02}" for i in range(1, 9)}
# Bài 10. Kiểm tra hợp đồng phiên, không giả lập đăng nhập thật.
schemes = api["components"]["securitySchemes"]
assert schemes["accessJwt"]["scheme"] == "bearer" and schemes["accessJwt"]["bearerFormat"] == "JWT"
cookie = schemes["refreshCookie"]
assert (cookie["type"], cookie["in"], cookie["name"]) == ("apiKey", "cookie", "__Host-nt_refresh")
policy = api["x-session-policy"]
assert policy["customerMaxSeconds"] == 7 * 86400
assert policy["adminMaxSeconds"] == 8 * 3600 and policy["adminIdleSeconds"] == 1800
assert api["paths"]["/api/v1/sessions/refresh"]["post"] == ops["refreshSession"]
assert all(ops[n]["x-role"] == "AUTHENTICATED" for n in ("getMe", "logout", "refreshSession"))
assert all(ops[n]["x-forbid-body"] and "requestBody" not in ops[n] for n in ("logout", "refreshSession"))
assert all("429" in ops[n]["responses"] for n in ("register", "login", "refreshSession"))
assert ops["login"]["x-role"] == ops["register"]["x-role"] == "PUBLIC"
for name, status in (("login", 200), ("refreshSession", 200), ("logout", 204)):
    headers = response(name, status)["headers"]
    assert headers["Cache-Control"]["schema"]["const"] == "no-store"
    assert headers["Set-Cookie"]["required"]
    value, *flags = headers["Set-Cookie"]["example"].split("; ")
    assert {"Secure", "HttpOnly", "SameSite=Lax", "Path=/"}.issubset(flags)
    assert not any(f.lower().startswith("domain=") for f in flags)
    key, secret = value.split("=", 1)
    assert key == cookie["name"] and bool(secret) == (name != "logout")
    assert ("Max-Age=0" in flags) == (name == "logout")
    if name == "logout":
        assert "content" not in response(name, status)
        continue
    profile = media(name, status)
    data = profile["example"]
    assert data["tokenType"] == "Bearer" and data["accessExpiresAt"] <= data["sessionExpiresAt"]
    for k in ("refreshToken", "sessionId", "password"):
        reject(profile["schema"], {**data, k: "not-allowed"})
    reject(profile["schema"], dict(data, tokenType="Basic"))
    reject(profile["schema"], dict(data, account=dict(data["account"], password="sample")))
    reject(profile["schema"], {k:v for k,v in data.items() if k != "accessToken"})
assert media("login",200)["example"]["sessionExpiresAt"] == media("refreshSession",200)["example"]["sessionExpiresAt"]
assert media("login",200)["example"]["accessToken"] != media("refreshSession",200)["example"]["accessToken"]
assert response("login",200)["headers"]["Set-Cookie"]["example"].split(";")[0] != response("refreshSession",200)["headers"]["Set-Cookie"]["example"].split(";")[0]
assert response("getMe", 401)["headers"]["WWW-Authenticate"]["example"].startswith("Bearer")
reject(body("login")["schema"], dict(email="a@example.test", password="sample", role="ADMIN"))
signup = body("register")["schema"]
for size in (15, 128):
    validate_schema(signup).validate(dict(email="a@example.test", password="😀" * size))
for size in (14, 129):
    reject(signup, dict(email="a@example.test", password="😀" * size))
assert api["x-websocket"]["x-role"] == "PUBLIC" and api["x-websocket"]["x-origin"]

cancel = ops["cancelTicket"]
assert api["paths"]["/api/v1/tickets/{ticketId}/cancellations"]["post"] == cancel
assert "requestBody" not in cancel and cancel["x-forbid-body"]
assert cancel["x-role"] == "CUSTOMER"
assert media("cancelTicket", 200)["example"]["status"] == "CANCELLED"
assert response("getMyTicket", 404) == response("cancelTicket", 404)
missing = media("cancelTicket", 404)
assert missing["example"] == {"code": "TICKET_NOT_FOUND"}
assert response("cancelTicket", 404)["headers"]["Cache-Control"]["schema"]["const"] == "no-store"
reject(missing["schema"], dict(missing["example"], status="COMPLETED"))
reject(missing["schema"], dict(missing["example"], ticketId=102))
reject(media("cancelTicket", 200)["schema"], dict(media("cancelTicket", 200)["example"], status="COMPLETED"))
conflict = media("cancelTicket", 409)["schema"]
validate_schema(conflict).validate({"code": "TICKET_ALREADY_COMPLETED", "status": "COMPLETED"})
reject(conflict, {"code": "TICKET_ALREADY_COMPLETED", "status": "REJECTED"})
reject(conflict, {"code": "TICKET_ALREADY_CANCELLED", "status": "CANCELLED"})

request = body("createTicket")
cart = request["examples"]["cart"]["value"]
direct = request["examples"]["buyNow"]["value"]
line = direct["items"][0]
for bad in ({}, dict(cart, customerId=7), dict(cart, items=[]), dict(cart, purchaseSource="BUY_NOW"),
            dict(cart, purchaseSource="X"), dict(cart, items=[line, line])):
    reject(request["schema"], bad)
for fields in ({"quantity": 0}, {"quantity": 1.5}, {"expectedPrice": -1},
               {"id": 1}, {"skuId": 0}, {"quantity": "1"}):
    reject(request["schema"], dict(direct, items=[dict(line, **fields)]))
key = next(resolve(p) for p in ops["createTicket"]["parameters"] if resolve(p)["name"] == "Idempotency-Key")
assert key["name"] == "Idempotency-Key" and key["required"]
reject(key["schema"], " ")
reject(media("createTicket", 201)["schema"], dict(ticketId=101, status="COMPLETED", totalVnd=500000))
reject(media("createTicket", 409)["schema"], {"code": "PRICE_CHANGED"})
for example in ("cart", "buyNow"):
    lines = request["examples"][example]["value"]["items"]
    amount = sum(row["quantity"] * row["expectedPrice"] for row in lines)
    assert amount == media("createTicket", 201)["examples"][example]["value"]["totalVnd"]
change = media("createTicket", 409)["examples"]["changed"]["value"]
price = {r["skuId"]: r["currentPrice"] for r in change["changes"]}
assert sum(r["quantity"] * price.get(r["skuId"], r["expectedPrice"]) for r in cart["items"]) == change["newTotalVnd"]

for name, value in [
    ("register", dict(email="a@example.test", password="sample-password-1", role="ADMIN")),
    ("setCartItem", dict(quantity=0)), ("addCartItem", dict(skuId=42, quantityToAdd=-1)),
    ("rejectTicket", dict(reason="   ")), ("adjustInventory", dict(delta=1, reason="  ")),
    ("adjustInventory", dict(delta=0, reason="check")), ("updateSku", dict(onHand=1)),
    ("createSku", dict(code="G41", priceVnd=-1)), ("updateProduct", {}),
]:
    reject(body(name)["schema"], value)
msg = api["x-websocket"]["messages"]["SkuUpdate"]
for field in ("ticketId", "customerId", "reserved", "cart"):
    reject(msg["schema"], {**msg["example"], field: 1})
print(f"PASS | {len(ops)} HTTP operations | {len(schemas)} schemas | {samples} examples | {rejected} negative tests")
