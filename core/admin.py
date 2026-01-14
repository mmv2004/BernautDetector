from django.contrib import admin
from .models import BurnoutTest, Scale, Question, AnswerOption, Assignment, TestResult

@admin.register(BurnoutTest)
class BurnoutTestAdmin(admin.ModelAdmin):
    list_display = ('title', 'is_system', 'author', 'created_at')
    search_fields = ('title',)

@admin.register(Scale)
class ScaleAdmin(admin.ModelAdmin):
    list_display = ('name', 'test')
    list_filter = ('test',)

class AnswerOptionInline(admin.TabularInline):
    model = AnswerOption
    extra = 3

@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ('text', 'test', 'scale', 'order')
    list_filter = ('test', 'scale')
    inlines = [AnswerOptionInline]

@admin.register(Assignment)
class AssignmentAdmin(admin.ModelAdmin):
    list_display = ('client', 'test', 'status', 'assigned_at')
    list_filter = ('status', 'assigned_at')
    search_fields = ('client__username', 'test__title')

@admin.register(TestResult)
class TestResultAdmin(admin.ModelAdmin):
    list_display = ('assignment', 'scale', 'score')
