frontend:
	@echo "Building frontend in debug mode..."
	cd src/frontend && npm run dev

backend:
	@echo "Running frontend in development mode..."
	@echo "Running backend server..."
	python src/backend/manage.py runserver

migration:
	@echo "Create database migrations..."
	python src/backend/manage.py makemigrations
	python src/backend/manage.py makemigrations api
	@read -p "Apply migrations? (y/n): " choice; \
	echo "You chose: $$choice"; \
	if [ "$$choice" = "y" ]; then \
		python src/backend/manage.py migrate; \
		python src/backend/manage.py migrate api; \
	else \
		echo "Skipping migrations."; \
	fi


borne_request:
	@echo "Creating a request for the charging station..."
	python src/backend/scripts/query/query_stations_paris.py
