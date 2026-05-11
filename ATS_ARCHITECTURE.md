# ATS Cracker - System Architecture

```mermaid
graph TD
    %% Define Styles
    classDef client fill:#3b82f6,stroke:#2563eb,stroke-width:2px,color:#fff
    classDef proxy fill:#10b981,stroke:#059669,stroke-width:2px,color:#fff
    classDef backend fill:#ef4444,stroke:#dc2626,stroke-width:2px,color:#fff
    classDef db fill:#6b7280,stroke:#4b5563,stroke-width:2px,color:#fff
    classDef logic fill:#f59e0b,stroke:#d97706,stroke-width:2px,color:#fff

    %% Components
    User((User / Browser))
    
    subgraph "Docker Compose Environment"
        
        %% Proxy Layer
        Nginx[Nginx Reverse Proxy\n:8861]:::proxy
        
        %% Frontend Layer
        subgraph "Frontend Container (Next.js 15)"
            NextUI[Client UI & Components]:::client
            NextActions[Server Actions API]:::client
            PDF[jsPDF Engine]:::client
        end
        
        %% Backend Layer
        subgraph "Backend Container (Django 5.1)"
            Gunicorn[Gunicorn WSGI]:::backend
            DRF[Django REST Framework]:::backend
            Auth[JWT Auth Service]:::backend
            
            subgraph "Internal Processing Hub"
                Scorer[ATS Scorer Engine]:::logic
                Flattener[Recursive Data Flattener]:::logic
            end
        end

        %% Data Layer
        DB[(PostgreSQL / SQLite)]:::db
        StaticVolume[(Docker Static Volume)]:::db
    end

    %% Flow Dynamics
    User -- "HTTP Requests" --> Nginx
    User <-- "PDF Download" --> PDF

    Nginx -- "Routes / to" --> NextUI
    Nginx -- "Routes /api to" --> Gunicorn
    Nginx -- "Serves Assets" --> StaticVolume

    NextUI -- "Triggers" --> NextActions
    NextUI -- "Renders" --> PDF
    NextActions -- "API Calls" --> Nginx

    Gunicorn --> DRF
    DRF -- "Validates" --> Auth
    DRF -- "Triggers Analysis" --> Scorer
    Scorer -- "Extracts Text" --> Flattener
    
    DRF -- "Persists Data" --> DB
    DRF -- "Collects" --> StaticVolume
```
