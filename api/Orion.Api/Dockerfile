# Builds the API for any container host (Render now, AWS later).
# Build context: api/Orion.Api. Set ConnectionStrings__Orion on the host.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY Orion.Api.csproj .
RUN dotnet restore
COPY . .
RUN dotnet publish --configuration Release --no-restore --output /app

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app .
# Render sends traffic to port 10000 unless PORT says otherwise.
ENV ASPNETCORE_HTTP_PORTS=10000
EXPOSE 10000
USER $APP_UID
ENTRYPOINT ["dotnet", "Orion.Api.dll"]
