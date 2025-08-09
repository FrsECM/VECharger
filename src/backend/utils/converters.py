import re

def string_as_bool(string:str):
    """Convert a string as a boolean value.

    Args:
        string (str): _description_

    Returns:
        _type_: _description_
    """
    if isinstance(string, bool):
        return string
    return string.lower().replace(' ','') in ['true', '1', 't', 'y', 'yes']


def coordinates_to_id(coordinates:list):
    """Convert a list of coordinates to a string.

    Args:
        coordinates (list): List of coordinates [longitude, latitude].

    Returns:
        str: String representation of the coordinates.
    """
    if not isinstance(coordinates, list) or len(coordinates) != 2:
        raise ValueError("Coordinates must be a list with two elements.")
    # Round the coordinates with 6 decimal
    coordinates = [f"{float(coord):011.6f}" for coord in coordinates]
    # Keep only digits to generate a unique 12 digits ID
    return re.sub(r'\D+', '', f"{coordinates[1]},{coordinates[0]}")  # latitude,longitude
