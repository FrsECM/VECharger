from django.contrib.gis.db import models

# Create your models here.
class ChargingStationModel(models.Model):
    # ID station, unique, correspond to 12 digits generated from coordinates
    id_station = models.CharField(max_length=255, primary_key=True)
    # Informations sur la source des données
    created_at = models.DateTimeField(auto_now_add=True)
    date_maj = models.DateField(blank=True, null=True,auto_now=True)
    # Informations sur l'amenageur et l'opérateur
    nom_amenageur = models.CharField(max_length=255, blank=True, null=True)
    siren_amenageur = models.CharField(max_length=255, blank=True, null=True)
    contact_amenageur = models.EmailField(blank=True, null=True)
    nom_operateur = models.CharField(max_length=255, blank=True, null=True)
    contact_operateur = models.EmailField(blank=True, null=True)
    telephone_operateur = models.CharField(max_length=50, blank=True, null=True)
    nom_enseigne = models.CharField(max_length=255, blank=True, null=True)
    # Identifications Station
    nom_station = models.CharField(max_length=255, blank=True, null=True)
    implantation_station = models.CharField(max_length=255, blank=True, null=True)
    adresse_station = models.CharField(max_length=255, blank=True, null=True)
    code_insee_commune = models.CharField(max_length=50, blank=True, null=True)
    nbre_pdc = models.IntegerField(blank=True, null=True)
    puissance_nominale = models.FloatField(blank=True, null=True)
    # Types de prises
    prise_type_ef = models.BooleanField(default=False)
    prise_type_2 = models.BooleanField(default=False)
    prise_type_combo_ccs = models.BooleanField(default=False)
    prise_type_chademo = models.BooleanField(default=False)
    prise_type_autre = models.BooleanField(default=False)
    cable_t2_attache = models.BooleanField(default=False)

    # Mode de paiements
    gratuit = models.BooleanField(default=False)
    paiement_acte = models.BooleanField(default=False)
    paiement_cb = models.BooleanField(default=False)
    paiement_autre = models.CharField(max_length=255, blank=True, null=True)
    tarification = models.TextField(blank=True, null=True)
    condition_acces = models.CharField(max_length=255, blank=True, null=True)
    reservation = models.BooleanField(default=False)
    # Horaires / Accessibilité
    horaires = models.CharField(max_length=255, blank=True, null=True)
    accessibilite_pmr = models.CharField(max_length=255, blank=True, null=True)
    restriction_gabarit = models.CharField(max_length=255, blank=True, null=True)
    station_deux_roues = models.BooleanField(default=False)
    # Informations EDF
    raccordement = models.CharField(max_length=255, blank=True, null=True)
    date_mise_en_service = models.DateField(blank=True, null=True)
    observations = models.TextField(blank=True, null=True)
    last_modified = models.DateTimeField(blank=True, null=True)
    # Identifications
    # Position
    coordonnees = models.PointField()  # Utilisation de PointField pour les coordonnées géographiques
    longitude = models.FloatField(blank=True, null=True)
    latitude = models.FloatField(blank=True, null=True)
    code_postal = models.CharField(max_length=50, blank=True, null=True)
    commune = models.CharField(max_length=255, blank=True, null=True)


    def __str__(self):
        return self.nom_station