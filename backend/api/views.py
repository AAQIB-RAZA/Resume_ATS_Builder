import json
import traceback
import logging

logger = logging.getLogger(__name__)

from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser
from .models import CV
from .pagination import CVPagination
from .serializers import CVSerializer
from .scorer import CVScorer
from .pdf_parser import parse_pdf_to_cv

class CVListView(generics.ListCreateAPIView):
    serializer_class = CVSerializer
    pagination_class = CVPagination
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return CV.objects.all().order_by('id')
        else:
            return CV.objects.filter(user=user).order_by('id')

    def perform_create(self, serializer):
        data = serializer.validated_data.get('data')
        if isinstance(data, dict):
            serializer.validated_data['data'] = json.dumps(data)
        serializer.save(user=self.request.user)

class CVDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CVSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return CV.objects.all()
        else:
            return CV.objects.filter(user=user)

class CVScanView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            cv = CV.objects.get(pk=pk, user=request.user)
            jd_text = request.data.get('jd_text', '')
            
            if not jd_text:
                return Response({"error": "Job description text is required."}, status=status.HTTP_400_BAD_REQUEST)
            
            scorer = CVScorer()
            # If cv.data is a string (JSON blob), load it. If it's already a dict, use it.
            cv_data = cv.data
            if isinstance(cv_data, str):
                cv_data = json.loads(cv_data)
                
            results = scorer.calculate_score(cv_data, jd_text)
            return Response(results, status=status.HTTP_200_OK)
            
        except CV.DoesNotExist:
            return Response({"error": "CV not found."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            traceback.print_exc()
            logger.error(f"Error in CVScanView: {str(e)}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ExtractPdfTextView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser]

    def post(self, request):
        pdf_file = request.FILES.get('pdf')
        if not pdf_file:
            return Response({"error": "No PDF file provided."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            from .pdf_parser import extract_text_from_pdf
            text = extract_text_from_pdf(pdf_file)
            return Response({"text": text}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class CVParsePdfView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser]

    def post(self, request):
        pdf_file = request.FILES.get('pdf')
        if not pdf_file:
            return Response({"error": "No PDF file provided."}, status=status.HTTP_400_BAD_REQUEST)
        if not pdf_file.name.lower().endswith('.pdf'):
            return Response({"error": "File must be a PDF."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            cv_data = parse_pdf_to_cv(pdf_file)
            title = cv_data.get('name') or pdf_file.name.replace('.pdf', '')
            cv = CV.objects.create(
                user=request.user,
                title=title,
                data=cv_data,
                is_uploaded=True
            )
            serializer = CVSerializer(cv, context={'request': request})
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        except Exception as e:
            traceback.print_exc()
            logger.error(f"Error in CVParsePdfView: {str(e)}")
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)