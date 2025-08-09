from django.urls import path
from .views import charging_stations, openchargemap

urlpatterns = [
    path('charging-stations/', charging_stations.get_charging_stations, name='get_charging_stations'),
    path('openchargemap/', openchargemap.get_charging_stations, name='openchargemap_stations'),
    path('openchargemap/<int:station_id>/', openchargemap.get_charging_station_details, name='openchargemap_station_details'),
]
