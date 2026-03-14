# Run this from the backend/ folder to generate migrations:
#
#   dotnet ef migrations add Init \
#     --project Taskflow.Infrastructure \
#     --startup-project Taskflow.API
#
# Then apply:
#
#   dotnet ef database update \
#     --project Taskflow.Infrastructure \
#     --startup-project Taskflow.API
#
# The API also auto-migrates on startup (db.Database.Migrate() in Program.cs)
# so you only need to run the commands above if you want to inspect the migration files.
