'use client';

import React, { useState } from 'react';
import { Sparkles, FileText, CornerDownLeft, Loader2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RESPONSE_TEMPLATES, ResponseTemplate } from '@/lib/ai/response-templates';
import { toast } from 'sonner';

interface ResponseTemplateLibraryProps {
  ticketId: string;
  onSelectTemplate: (text: string) => void;
}

export function ResponseTemplateLibrary({ ticketId, onSelectTemplate }: ResponseTemplateLibraryProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<ResponseTemplate | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [isPersonalizing, setIsPersonalizing] = useState(false);

  // Group templates by category
  const categories = ['All', ...Array.from(new Set(RESPONSE_TEMPLATES.map((t) => t.category)))];

  const filteredTemplates = activeCategory === 'All'
    ? RESPONSE_TEMPLATES
    : RESPONSE_TEMPLATES.filter((t) => t.category === activeCategory);

  const handlePersonalize = async (template: ResponseTemplate) => {
    setIsPersonalizing(true);
    const toastId = toast.loading('Personalizing template with Gemini...');
    try {
      const res = await fetch('/api/ai/suggest-response', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId,
          templateBody: template.body,
        }),
      });

      if (!res.ok) throw new Error('Failed to personalize template');
      const data = await res.json();
      
      onSelectTemplate(data.suggestion);
      toast.success('Template personalized with AI!', { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('Failed to run AI personalization', { id: toastId });
    } finally {
      setIsPersonalizing(false);
    }
  };

  const handleInsertDirect = (template: ResponseTemplate) => {
    onSelectTemplate(template.body);
    toast.success('Template inserted directly');
  };

  return (
    <Card className="border border-muted bg-card hover:shadow-md transition-shadow duration-200">
      <CardHeader className="pb-3">
        <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <FileText className="h-4 w-4 text-primary" />
          Reply Templates
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-muted pb-3">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setActiveCategory(cat);
                setSelectedTemplate(null);
              }}
              className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                activeCategory === cat
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-secondary/40 text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Template List */}
        <div className="grid gap-2 max-h-[190px] overflow-y-auto pr-1">
          {filteredTemplates.map((template) => (
            <div
              key={template.id}
              onClick={() => setSelectedTemplate(selectedTemplate?.id === template.id ? null : template)}
              className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                selectedTemplate?.id === template.id
                  ? 'border-primary bg-primary/5 shadow-sm'
                  : 'border-muted bg-secondary/15 hover:bg-secondary/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground">{template.name}</span>
                <span className="text-[9px] font-semibold text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
                  {template.category}
                </span>
              </div>
              
              {selectedTemplate?.id === template.id && (
                <div 
                  className="mt-2.5 pt-2.5 border-t border-muted/50 space-y-3 animate-in fade-in slide-in-from-top-1 duration-200"
                  onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside
                >
                  <div className="bg-background/80 rounded border p-2 font-mono text-[10px] text-muted-foreground max-h-[90px] overflow-y-auto whitespace-pre-wrap leading-relaxed">
                    {template.body}
                  </div>
                  
                  <div className="flex items-center gap-2 justify-end">
                    <Button
                      variant="outline"
                      size="xs"
                      type="button"
                      className="h-7 text-[10px] font-bold border-muted hover:bg-secondary hover:text-foreground cursor-pointer"
                      onClick={() => handleInsertDirect(template)}
                      disabled={isPersonalizing}
                    >
                      <CornerDownLeft className="h-3 w-3 mr-1" />
                      Insert As Is
                    </Button>
                    <Button
                      size="xs"
                      type="button"
                      className="h-7 text-[10px] font-bold bg-primary hover:bg-primary/95 text-primary-foreground gap-1 hover:shadow-sm cursor-pointer"
                      onClick={() => handlePersonalize(template)}
                      disabled={isPersonalizing}
                    >
                      {isPersonalizing ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Sparkles className="h-3 w-3 animate-pulse" />
                      )}
                      Personalize with AI
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
