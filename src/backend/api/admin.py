from django.contrib import admin
from .models.chargingstation import ChargingStationModel  # Import the ChargingStation model
# Register your models here.
admin.site.register(ChargingStationModel)
