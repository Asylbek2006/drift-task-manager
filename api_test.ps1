# API test script for Windows PowerShell
# Run with: powershell -ExecutionPolicy Bypass -File api_test.ps1

$Base = "http://localhost:5000/api"

Write-Host "=== 1. Register ===" -ForegroundColor Cyan
$registerBody = @{ name = "Test User"; email = "test@example.com"; password = "test123" } | ConvertTo-Json
try {
    $registerResponse = Invoke-RestMethod -Uri "$Base/auth/register" -Method Post -ContentType "application/json" -Body $registerBody
    $registerResponse | ConvertTo-Json -Depth 5
} catch {
    Write-Host "Register failed (user may already exist, trying login instead): $_" -ForegroundColor Yellow
}

Write-Host "`n=== 2. Login ===" -ForegroundColor Cyan
$loginBody = @{ email = "test@example.com"; password = "test123" } | ConvertTo-Json
$loginResponse = Invoke-RestMethod -Uri "$Base/auth/login" -Method Post -ContentType "application/json" -Body $loginBody
$loginResponse | ConvertTo-Json -Depth 5
$token = $loginResponse.data.token
Write-Host "TOKEN=$token"

$headers = @{ Authorization = "Bearer $token" }

Write-Host "`n=== 3. Get profile (protected) ===" -ForegroundColor Cyan
Invoke-RestMethod -Uri "$Base/users/profile" -Headers $headers | ConvertTo-Json -Depth 5

Write-Host "`n=== 4. Create task ===" -ForegroundColor Cyan
$taskBody = @{ title = "Test Task"; priority = "high" } | ConvertTo-Json
Invoke-RestMethod -Uri "$Base/tasks" -Method Post -ContentType "application/json" -Headers $headers -Body $taskBody | ConvertTo-Json -Depth 5

Write-Host "`n=== 5. Get tasks (search/filter/pagination) ===" -ForegroundColor Cyan
Invoke-RestMethod -Uri "$Base/tasks?search=Test&page=1&limit=5" -Headers $headers | ConvertTo-Json -Depth 5

Write-Host "`n=== 6. No token = should be 401 ===" -ForegroundColor Cyan
try {
    Invoke-RestMethod -Uri "$Base/tasks" -Method Get
} catch {
    Write-Host "Status: $($_.Exception.Response.StatusCode.value__)" -ForegroundColor Green
}
