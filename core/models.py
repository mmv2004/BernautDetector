from django.db import models
from django.contrib.auth.models import User
from ckeditor.fields import RichTextField

class BurnoutTest(models.Model):
    CATEGORY_CHOICES = [
        ('personal', 'Личностное выгорание'),
        ('professional', 'Профессиональное выгорание'),
        ('interpersonal', 'Межличностное выгорание'),
        ('organizational', 'Организационное выгорание'),
    ]
    INTERPRETATION_TYPE_CHOICES = [
        ('sum', 'Простая сумма баллов'),
        ('average', 'Среднее арифметическое'),
        ('percentage', 'Процент от максимума'),
    ]
    title = models.CharField(max_length=200, verbose_name="Название")
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES, default='professional', verbose_name="Категория")
    description = RichTextField(verbose_name="Описание", blank=True, null=True)
    instruction = models.TextField(verbose_name="Инструкция", blank=True, default='', null=True)
    interpretation_type = models.CharField(max_length=20, choices=INTERPRETATION_TYPE_CHOICES, default='sum', verbose_name="Тип расчета")
    is_system = models.BooleanField(default=False, verbose_name="Системный")
    author = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_tests')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

class Scale(models.Model):
    test = models.ForeignKey(BurnoutTest, on_delete=models.CASCADE, related_name='scales')
    name = models.CharField(max_length=200, verbose_name="Название шкалы")
    description = models.TextField(blank=True, verbose_name="Описание шкалы")
    min_score = models.IntegerField(default=0, verbose_name="Мин. балл")
    max_score = models.IntegerField(default=100, verbose_name="Макс. балл")

    def __str__(self):
        return f"{self.test.title} - {self.name}"

class ScaleInterpretation(models.Model):
    scale = models.ForeignKey(Scale, on_delete=models.CASCADE, related_name='interpretations')
    min_value = models.IntegerField(verbose_name="От (балл)")
    max_value = models.IntegerField(verbose_name="До (балл)")
    text = models.TextField(verbose_name="Текст интерпретации")
    level = models.CharField(max_length=50, verbose_name="Уровень (напр. Низкий)", blank=True)

class Question(models.Model):
    test = models.ForeignKey(BurnoutTest, on_delete=models.CASCADE, related_name='questions')
    scale = models.ForeignKey(Scale, on_delete=models.SET_NULL, null=True, blank=True, related_name='questions')
    text = models.TextField(verbose_name="Текст вопроса")
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']

class AnswerOption(models.Model):
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name='options')
    text = models.CharField(max_length=200, verbose_name="Вариант ответа")
    value = models.IntegerField(verbose_name="Балл")
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']

class Assignment(models.Model):
    STATUS_CHOICES = [
        ('new', 'Новый'),
        ('in_progress', 'В процессе'),
        ('completed', 'Завершен'),
    ]
    TYPE_CHOICES = [
        ('assigned', 'По назначению'),
        ('self', 'Самостоятельно'),
    ]
    client = models.ForeignKey(User, on_delete=models.CASCADE, related_name='assignments')
    test = models.ForeignKey(BurnoutTest, on_delete=models.CASCADE, related_name='assignments')
    psychologist = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_assignments')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='new')
    assignment_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='assigned')
    assigned_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.client.username} - {self.test.title} ({self.get_assignment_type_display()})"

class UserAnswer(models.Model):
    assignment = models.ForeignKey(Assignment, on_delete=models.CASCADE, related_name='user_answers')
    question = models.ForeignKey(Question, on_delete=models.CASCADE)
    selected_option = models.ForeignKey(AnswerOption, on_delete=models.CASCADE)
    value = models.IntegerField()

class TestResult(models.Model):
    assignment = models.ForeignKey(Assignment, on_delete=models.CASCADE, related_name='results')
    scale = models.ForeignKey(Scale, on_delete=models.CASCADE, null=True, blank=True)
    score = models.FloatField()
    interpretation = models.TextField()
