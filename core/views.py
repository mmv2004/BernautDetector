from django.http import HttpResponseBadRequest
from django.db import transaction
from django.shortcuts import render, get_object_or_404, redirect
from django.contrib.auth.decorators import login_required, user_passes_test
from django.contrib.auth.models import User
from django.contrib.auth import login
from .models import BurnoutTest, Assignment, Question, AnswerOption, UserAnswer, TestResult, Scale, ScaleInterpretation
from django.utils import timezone
from django.db.models import Count

def is_admin_or_psychologist(user):
    return user.is_superuser or user.is_staff

@login_required
def dashboard(request):
    try:
        if is_admin_or_psychologist(request.user):
            assignments = Assignment.objects.filter(assignment_type='assigned', status='new').select_related('client', 'test').order_by('-assigned_at')
            stats = {
                'total_clients': User.objects.filter(is_staff=False, is_superuser=False).count(),
                'completed_tests': Assignment.objects.filter(status='completed', assignment_type='assigned').count(),
                'pending_tests': Assignment.objects.filter(status='new', assignment_type='assigned').count(),
            }
            return render(request, 'core/psychologist_dashboard.html', {
                'assignments': assignments,
                'stats': stats
            })
        else:
            assignments = Assignment.objects.filter(client=request.user, assignment_type='assigned', status='new').select_related('test').order_by('-assigned_at')
            return render(request, 'core/client_dashboard.html', {'assignments': assignments})
    except Exception as e:
        # Emergency self-correction for missing columns
        from django.db import connection
        with connection.cursor() as cursor:
            cursor.execute("ALTER TABLE core_burnouttest ADD COLUMN IF NOT EXISTS interpretation_type varchar(20) DEFAULT 'sum' NOT NULL;")
            cursor.execute("ALTER TABLE core_scale ADD COLUMN IF NOT EXISTS min_score integer DEFAULT 0 NOT NULL;")
            cursor.execute("ALTER TABLE core_scale ADD COLUMN IF NOT EXISTS max_score integer DEFAULT 100 NOT NULL;")
        return redirect('dashboard')

@login_required
def test_results_list(request):
    query = request.GET.get('q', '')
    test_type = request.GET.get('type', '')
    
    if is_admin_or_psychologist(request.user):
        results = Assignment.objects.filter(status='completed').select_related('client', 'test').order_by('-completed_at')
        if query:
            results = results.filter(client__username__icontains=query) | results.filter(client__first_name__icontains=query) | results.filter(test__title__icontains=query)
    else:
        results = Assignment.objects.filter(client=request.user, status='completed').select_related('test').order_by('-completed_at')
        if query:
            results = results.filter(test__title__icontains=query)
            
    if test_type:
        results = results.filter(assignment_type=test_type)
        
    return render(request, 'core/test_results_list.html', {'results': results, 'query': query, 'test_type': test_type})

@login_required
def test_list(request):
    query = request.GET.get('q', '')
    category = request.GET.get('category', '')
    tests = BurnoutTest.objects.all().prefetch_related('questions')
    if query:
        tests = tests.filter(title__icontains=query) | tests.filter(description__icontains=query)
    if category:
        tests = tests.filter(category=category)
    categories = BurnoutTest.CATEGORY_CHOICES
    return render(request, 'core/test_list.html', {
        'tests': tests, 
        'query': query, 
        'category': category,
        'categories': categories
    })

@login_required
@user_passes_test(is_admin_or_psychologist)
def manage_clients(request):
    search_client = request.GET.get('search_client', '')
    clients = User.objects.filter(is_staff=False, is_superuser=False).prefetch_related('assignments', 'assignments__test')
    
    if search_client:
        clients = clients.filter(username__icontains=search_client) | clients.filter(first_name__icontains=search_client) | clients.filter(last_name__icontains=search_client)
        
    tests = BurnoutTest.objects.all().order_by('category', 'title')
    
    if request.method == 'POST':
        action = request.POST.get('action')
        if action == 'assign':
            client_id = request.POST.get('client_id')
            test_id = request.POST.get('test_id')
            if client_id and test_id:
                Assignment.objects.create(
                    client_id=client_id,
                    test_id=test_id,
                    psychologist=request.user,
                    status='new',
                    assignment_type='assigned'
                )
        elif action == 'delete_assignment':
            assignment_id = request.POST.get('assignment_id')
            Assignment.objects.filter(id=assignment_id).delete()
        return redirect('manage_clients')
        
    return render(request, 'core/manage_clients.html', {
        'clients': clients, 
        'tests': tests,
        'search_client': search_client
    })

@login_required
@user_passes_test(is_admin_or_psychologist)
def create_test(request):
    if request.method == 'POST':
        title = request.POST.get('title')
        category = request.POST.get('category', 'professional')
        description = request.POST.get('description', '')
        if title:
            test = BurnoutTest.objects.create(
                title=title,
                category=category,
                description=description,
                author=request.user,
                is_system=False
            )
            return redirect('edit_test', test_id=test.id)
    categories = BurnoutTest.CATEGORY_CHOICES
    return render(request, 'core/create_test.html', {'categories': categories})

@login_required
@user_passes_test(is_admin_or_psychologist)
def edit_test(request, test_id):
    test = get_object_or_404(BurnoutTest, id=test_id)
    if request.method == 'POST':
        action = request.POST.get('action')
        if action == 'update_test':
            test.title = request.POST.get('title')
            test.category = request.POST.get('category')
            test.description = request.POST.get('description')
            test.instruction = request.POST.get('instruction') or ''
            test.interpretation_type = request.POST.get('interpretation_type', 'sum')
            test.save()
            return redirect('edit_test', test_id=test.id)
        elif action == 'add_scale':
            name = request.POST.get('scale_name')
            if name:
                Scale.objects.create(test=test, name=name)
        elif action == 'add_interpretation':
            scale_id = request.POST.get('scale_id')
            min_val = int(request.POST.get('min_value'))
            max_val = int(request.POST.get('max_value'))
            if scale_id:
                # Удаляем старые интерпретации, которые пересекаются или полностью совпадают, 
                # чтобы не было дублей для одного и того же диапазона
                ScaleInterpretation.objects.filter(
                    scale_id=scale_id, 
                    min_value=min_val, 
                    max_value=max_val
                ).delete()
                
                ScaleInterpretation.objects.create(
                    scale_id=scale_id,
                    min_value=min_val,
                    max_value=max_val,
                    text=request.POST.get('text'),
                    level=request.POST.get('level', '')
                )
            return redirect(f"{request.path}#scale-section")
        elif action == 'delete_interpretation':
            interp_id = request.POST.get('interp_id')
            if interp_id:
                ScaleInterpretation.objects.filter(id=interp_id).delete()
            return redirect(f"{request.path}#scale-section")
        elif action == 'add_question':
            text = request.POST.get('question_text')
            scale_id = request.POST.get('scale_id')
            if text:
                scale = Scale.objects.get(id=scale_id) if scale_id else None
                Question.objects.create(test=test, scale=scale, text=text, order=test.questions.count() + 1)
        elif action == 'add_option':
            question_id = request.POST.get('question_id')
            opt_text = request.POST.get('option_text')
            value = request.POST.get('option_value')
            if question_id and opt_text and value:
                question = Question.objects.get(id=question_id)
                AnswerOption.objects.create(question=question, text=opt_text, value=int(value), order=question.options.count() + 1)
            return redirect(f"{request.path}#question-{question_id}")
        elif action == 'delete_test':
            test.delete()
            return redirect('test_list')
            
    return render(request, 'core/edit_test.html', {'test': test})

def register(request):
    if request.user.is_authenticated:
        return redirect('dashboard')
    if request.method == 'POST':
        username = request.POST.get('username')
        full_name = request.POST.get('full_name')
        password = request.POST.get('password')
        if username and password:
            user = User.objects.create_user(username=username, password=password)
            user.first_name = full_name
            user.save()
            login(request, user)
            return redirect('dashboard')
    return render(request, 'registration/register.html', {'is_register_page': True})

@login_required
@transaction.atomic
def take_test(request, assignment_id=None, test_id=None):
    if assignment_id:
        assignment = get_object_or_404(Assignment, id=assignment_id, client=request.user)
    elif test_id:
        test = get_object_or_404(BurnoutTest, id=test_id)
        assignment = Assignment.objects.create(
            client=request.user,
            test=test,
            status='in_progress',
            assignment_type='self'
        )
    else:
        return redirect('test_list')

    if assignment.status == 'completed':
        return redirect('test_result', assignment_id=assignment.id)
    
    questions = Question.objects.filter(test=assignment.test).prefetch_related('options')
    
    if request.method == 'POST':
        selected = []
        for q in questions:
            choice = request.POST.get(f'q_{q.pk}')
            option = next((o for o in q.options.all() if str(o.pk) == choice), None)
            if option is None:
                return HttpResponseBadRequest('Выберите один вариант для каждого вопроса.')
            selected.append(UserAnswer(assignment=assignment, question=q,
                                       selected_option=option, value=option.value))
        if not selected:
            return HttpResponseBadRequest('В тесте нет вопросов.')
        UserAnswer.objects.filter(assignment=assignment).delete()
        UserAnswer.objects.bulk_create(selected)

        assignment.status = 'completed'
        assignment.completed_at = timezone.now()
        assignment.save()
        
        # Calculate results based on scales
        TestResult.objects.filter(assignment=assignment).delete()
        for scale in assignment.test.scales.all():
            answers = UserAnswer.objects.filter(assignment=assignment, question__scale=scale)
            if answers.exists():
                raw_score = sum(a.value for a in answers)
                count = answers.count()
                
                # Apply calculation type
                if assignment.test.interpretation_type == 'average':
                    score = raw_score / count if count > 0 else 0
                elif assignment.test.interpretation_type == 'percentage':
                    # Assuming max score is handled per scale or global
                    score = (raw_score / (count * 5)) * 100 if count > 0 else 0 # 5 is typical max per q
                else: # sum
                    score = raw_score

                # Find predefined interpretation
                interp_obj = scale.interpretations.filter(min_value__lte=score, max_value__gte=score).first()
                if interp_obj:
                    interp = f"{interp_obj.level}: {interp_obj.text}"
                else:
                    # Fallback generic
                    interp = "Низкий уровень" if score < 15 else ("Средний уровень" if score < 30 else "Высокий уровень")
                
                TestResult.objects.create(
                    assignment=assignment,
                    scale=scale,
                    score=score,
                    interpretation=interp
                )
        return redirect('test_result', assignment_id=assignment.id)
        
    return render(request, 'core/take_test.html', {'assignment': assignment, 'questions': questions})

@login_required
def test_result(request, assignment_id):
    assignment = get_object_or_404(Assignment, id=assignment_id)
    if not is_admin_or_psychologist(request.user) and assignment.client != request.user:
        return redirect('dashboard')
    results = assignment.results.select_related('scale').all()
    return render(request, 'core/test_result.html', {'assignment': assignment, 'results': results})
