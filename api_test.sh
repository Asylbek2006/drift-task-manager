#!/bin/bash
BASE="http://localhost:5000/api"

echo "=== 1. Register ==="
curl -s -X POST $BASE/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","email":"test@example.com","password":"test123"}' | head -c 500
echo -e "\n"

echo "=== 2. Login ==="
RESPONSE=$(curl -s -X POST $BASE/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123"}')
echo $RESPONSE
TOKEN=$(echo $RESPONSE | grep -o '"token":"[^"]*' | cut -d'"' -f4)
echo "TOKEN=$TOKEN"
echo -e "\n"

echo "=== 3. Get profile (protected) ==="
curl -s $BASE/users/profile -H "Authorization: Bearer $TOKEN"
echo -e "\n"

echo "=== 4. Create task ==="
curl -s -X POST $BASE/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"title":"Test Task","priority":"high"}'
echo -e "\n"

echo "=== 5. Get tasks (with search/filter/pagination) ==="
curl -s "$BASE/tasks?search=Test&page=1&limit=5" -H "Authorization: Bearer $TOKEN"
echo -e "\n"

echo "=== 6. No token = 401 ==="
curl -s -o /dev/null -w "Status: %{http_code}\n" $BASE/tasks
