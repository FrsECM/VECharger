import os
import requests
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt
from django.conf import settings
import json
import re

# Clé API OpenChargeMap - à définir dans les variables d'environnement ou settings
OPENCHARGEMAP_API_KEY = getattr(settings, 'OPENCHARGEMAP_API_KEY', '484b5734-d44f-4eff-a242-3b5c6f750821')
OPENCHARGEMAP_BASE_URL = "https://api.openchargemap.io/v3/poi/"

@csrf_exempt
@require_http_methods(["GET"])
def get_charging_stations(request):
    """
    Proxy pour l'API OpenChargeMap qui masque la clé API au frontend
    """
    try:
        # Récupérer les paramètres de la requête
        params = {
            'output': 'json',
            'countrycode': request.GET.get('countrycode', 'FR'),
            'maxresults': request.GET.get('maxresults', '500'),
            'compact': request.GET.get('compact', 'true'),
            'verbose': request.GET.get('verbose', 'false'),
        }
        
        # Ajouter la clé API si elle est disponible
        if OPENCHARGEMAP_API_KEY:
            params['key'] = OPENCHARGEMAP_API_KEY
        
        # Ajouter d'autres paramètres optionnels s'ils sont fournis
        optional_params = [
            'latitude', 'longitude', 'distance', 'distanceunit',
            'operatorid', 'connectiontypeid', 'levelid', 'minpowerkw',
            'maxresults', 'includecomments', 'modifiedsince', 'boundingbox'
        ]

        
        for param in optional_params:
            value = request.GET.get(param)
            if value:
                if param == 'boundingbox':
                    # Si boundingbox est fourni, le formater correctement
                    try:
                        # Format attendu: (lat1,lng1,lat2,lng2)
                        # Remove () and spaces with re.sub
                        value = re.sub(r'[()]', '', value)
                        coords = value.split(',')
                        if len(coords) != 4:
                            return JsonResponse({'error': 'Invalid bounding box format, expected 4 values : lat1,lng1,lat2,lng2'}, status=400)
                        params['boundingbox'] = f"({','.join(coords[:2])}),({','.join(coords[2:])})"
                    except ValueError:
                        return JsonResponse({'error': 'Invalid bounding box format, expected (lat1,lng1),(lat2,lng2)'}, status=400)
                else:
                    params[param] = value

        # Faire la requête à l'API OpenChargeMap
        response = requests.get(OPENCHARGEMAP_BASE_URL, params=params, timeout=30)
        response.raise_for_status()
        
        # Retourner les données JSON
        data = response.json()
        return JsonResponse(data, safe=False)
        
    except requests.exceptions.RequestException as e:
        return JsonResponse({
            'error': 'Erreur lors de la communication avec l\'API OpenChargeMap',
            'message': str(e)
        }, status=500)
    
    except json.JSONDecodeError:
        return JsonResponse({
            'error': 'Erreur lors du décodage de la réponse JSON'
        }, status=500)
    
    except Exception as e:
        return JsonResponse({
            'error': 'Erreur interne du serveur',
            'message': str(e)
        }, status=500)

@csrf_exempt
@require_http_methods(["GET"])
def get_charging_station_details(request, station_id):
    """
    Récupérer les détails d'une station de recharge spécifique
    """
    try:
        params = {
            'output': 'json',
            'chargepointid': station_id,
            'includecomments': 'true',
            'verbose': 'true'
        }
        
        if OPENCHARGEMAP_API_KEY:
            params['key'] = OPENCHARGEMAP_API_KEY
        
        response = requests.get(OPENCHARGEMAP_BASE_URL, params=params, timeout=30)
        response.raise_for_status()
        
        data = response.json()
        return JsonResponse(data, safe=False)
        
    except requests.exceptions.RequestException as e:
        return JsonResponse({
            'error': 'Erreur lors de la communication avec l\'API OpenChargeMap',
            'message': str(e)
        }, status=500)
    
    except Exception as e:
        return JsonResponse({
            'error': 'Erreur interne du serveur',
            'message': str(e)
        }, status=500)
