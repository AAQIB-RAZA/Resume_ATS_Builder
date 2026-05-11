from django.urls import path
from .views import CVListView, CVDetailView, CVScanView, CVParsePdfView, ExtractPdfTextView

urlpatterns = [
    path('cv/', CVListView.as_view(), name='cv-list'),
    path('cv/parse-pdf/', CVParsePdfView.as_view(), name='cv-parse-pdf'),
    path('cv/extract-pdf-text/', ExtractPdfTextView.as_view(), name='extract-pdf-text'),
    path('cv/<int:pk>/', CVDetailView.as_view(), name='cv-detail'),
    path('cv/<int:pk>/scan/', CVScanView.as_view(), name='cv-scan'),
]