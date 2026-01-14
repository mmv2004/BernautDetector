from django.urls import path
from django.contrib.auth import views as auth_views
from . import views

urlpatterns = [
    path('', views.dashboard, name='dashboard'),
    path('tests/', views.test_list, name='test_list'),
    path('tests/create/', views.create_test, name='create_test'),
    path('tests/edit/<int:test_id>/', views.edit_test, name='edit_test'),
    path('clients/', views.manage_clients, name='manage_clients'),
    path('register/', views.register, name='register'),
    path('login/', auth_views.LoginView.as_view(template_name='registration/login.html'), name='login'),
    path('logout/', auth_views.LogoutView.as_view(next_page='login'), name='logout'),
    path('take_test/<int:assignment_id>/', views.take_test, name='take_test'),
    path('test_result/<int:assignment_id>/', views.test_result, name='test_result'),
    path('results/', views.test_results_list, name='test_results_list'),
    path('take_test_self/<int:test_id>/', views.take_test, name='take_test_self'),
]
