FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
WORKDIR /app
EXPOSE 8080

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["Taskflow.API/Taskflow.API.csproj", "Taskflow.API/"]
COPY ["Taskflow.Application/Taskflow.Application.csproj", "Taskflow.Application/"]
COPY ["Taskflow.Core/Taskflow.Core.csproj", "Taskflow.Core/"]
COPY ["Taskflow.Infrastructure/Taskflow.Infrastructure.csproj", "Taskflow.Infrastructure/"]
RUN dotnet restore "Taskflow.API/Taskflow.API.csproj"
COPY . .
RUN dotnet publish "Taskflow.API/Taskflow.API.csproj" -c Release -o /app/publish

FROM base AS final
WORKDIR /app
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "Taskflow.API.dll"]
