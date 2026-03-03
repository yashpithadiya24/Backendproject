# Thunder Client API Guide

Base URL:

`http://localhost:5000/api`

## Health Check

- `GET /health`

## Master CRUD Endpoints

- `GET /statuses`
- `POST /statuses`
- `GET /statuses/:id`
- `PUT /statuses/:id`
- `DELETE /statuses/:id`

Same CRUD pattern for:

- `/departments`
- `/persons`
- `/service-types`
- `/request-types`
- `/request-type-person-mappings`

## Request Endpoints

- `GET /requests`
- `POST /requests`
- `GET /requests/:id`
- `PUT /requests/:id`
- `DELETE /requests/:id`
- `POST /requests/:id/assign`
- `POST /requests/:id/approve`
- `POST /requests/:id/replies`
- `POST /requests/:id/close`

## Sample Payloads

Create status:

```json
{
  "name": "Reopened"
}
```

Create person:

```json
{
  "name": "Amit Tech",
  "email": "amit.tech@company.com",
  "departmentId": 1,
  "role": "Technician"
}
```

Create request:

```json
{
  "requesterName": "Rina",
  "title": "Printer not working",
  "description": "Printer in admin room is offline.",
  "departmentId": 1,
  "requestTypeId": 1,
  "priority": "Medium"
}
```

Assign request:

```json
{
  "personId": 1
}
```

Add reply:

```json
{
  "authorRole": "Technician",
  "authorName": "Rakesh IT",
  "message": "Issue diagnosed, replacing cable."
}
```
