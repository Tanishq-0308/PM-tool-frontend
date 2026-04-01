import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Settings, Loader2, CheckCircle2 } from "lucide-react";
import api from "@/lib/api";
import { ENDPOINTS } from "@/constants/api";
import { QUERY_KEYS } from "@/lib/query";
import { toast } from "@/hooks/use-toast";
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import type { Workspace } from "@/types";

export default function SettingsPage() {
  const qc = useQueryClient();
  const { data: ws, isLoading } = useQuery({ queryKey: QUERY_KEYS.settings(), queryFn: () => api.get<Workspace>(ENDPOINTS.SETTINGS).then((r) => r.data) });

  const [form, setForm] = useState<Record<string, any>>({});
  useEffect(() => { if (ws) setForm({ name: ws.name, timezone: ws.timezone, smtp_host: ws.smtp_host, smtp_port: ws.smtp_port, smtp_user: ws.smtp_user, smtp_sender: ws.smtp_sender, smtp_password: "", spur_sender: ws.spur_sender, spur_api_key: "", llm_provider: ws.llm_provider, llm_model: ws.llm_model, llm_enabled: ws.llm_enabled, openai_api_key: "", anthropic_api_key: "", whatsapp_enabled: ws.whatsapp_enabled }); }, [ws]);

  const updateMutation = useMutation({
    mutationFn: (data: any) => {
      const payload = { ...data };
      if (!payload.smtp_password) delete payload.smtp_password;
      if (!payload.spur_api_key) delete payload.spur_api_key;
      if (!payload.openai_api_key) delete payload.openai_api_key;
      if (!payload.anthropic_api_key) delete payload.anthropic_api_key;
      return api.patch(ENDPOINTS.SETTINGS, payload);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: QUERY_KEYS.settings() }); toast({ title: "Settings saved" }); },
    onError: (err: any) => toast({ variant: "destructive", title: "Error", description: err?.response?.data?.detail || "Failed" }),
  });

  const testSmtpMutation = useMutation({
    mutationFn: () => api.post(ENDPOINTS.TEST_SMTP),
    onSuccess: () => toast({ title: "SMTP connection successful" }),
    onError: (err: any) => toast({ variant: "destructive", title: "SMTP test failed", description: err?.response?.data?.detail }),
  });

  const set = (key: string, value: any) => setForm((f) => ({ ...f, [key]: value }));

  if (isLoading) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" description="Manage workspace configuration">
        <Button onClick={() => updateMutation.mutate(form)} disabled={updateMutation.isPending}>
          {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Save changes
        </Button>
      </PageHeader>

      <div className="grid gap-6">
        {/* General */}
        <Card>
          <CardHeader><CardTitle className="text-base">General</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Workspace name</Label><Input value={form.name || ""} onChange={(e) => set("name", e.target.value)} /></div>
            <div className="space-y-2"><Label>Timezone</Label><Input value={form.timezone || ""} onChange={(e) => set("timezone", e.target.value)} /></div>
          </CardContent>
        </Card>

        {/* SMTP */}
        <Card>
          <CardHeader><CardTitle className="text-base">Email (SMTP)</CardTitle><CardDescription>Configure SMTP for email notifications</CardDescription></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>SMTP host</Label><Input value={form.smtp_host || ""} onChange={(e) => set("smtp_host", e.target.value)} /></div>
            <div className="space-y-2"><Label>Port</Label><Input type="number" value={form.smtp_port || 587} onChange={(e) => set("smtp_port", parseInt(e.target.value))} /></div>
            <div className="space-y-2"><Label>Username</Label><Input value={form.smtp_user || ""} onChange={(e) => set("smtp_user", e.target.value)} /></div>
            <div className="space-y-2"><Label>Password</Label><Input type="password" value={form.smtp_password || ""} onChange={(e) => set("smtp_password", e.target.value)} placeholder="Leave blank to keep current" /></div>
            <div className="space-y-2"><Label>Sender email</Label><Input value={form.smtp_sender || ""} onChange={(e) => set("smtp_sender", e.target.value)} /></div>
            <div className="flex items-end">
              <Button variant="outline" size="sm" onClick={() => testSmtpMutation.mutate()} disabled={testSmtpMutation.isPending}>
                {testSmtpMutation.isPending ? <Loader2 className="mr-2 h-3 w-3 animate-spin" /> : <CheckCircle2 className="mr-2 h-3 w-3" />}Test SMTP
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* WhatsApp */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div><CardTitle className="text-base">WhatsApp (Spur)</CardTitle><CardDescription>Send WhatsApp notifications via Spur API</CardDescription></div>
              <Switch checked={form.whatsapp_enabled || false} onCheckedChange={(v) => set("whatsapp_enabled", v)} />
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2"><Label>Spur sender</Label><Input value={form.spur_sender || ""} onChange={(e) => set("spur_sender", e.target.value)} /></div>
            <div className="space-y-2"><Label>API key</Label><Input type="password" value={form.spur_api_key || ""} onChange={(e) => set("spur_api_key", e.target.value)} placeholder="Leave blank to keep current" /></div>
          </CardContent>
        </Card>

        {/* LLM */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div><CardTitle className="text-base">AI / LLM</CardTitle><CardDescription>Configure AI features for task creation and email drafts</CardDescription></div>
              <Switch checked={form.llm_enabled || false} onCheckedChange={(v) => set("llm_enabled", v)} />
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Provider</Label>
              <Select value={form.llm_provider || "openai"} onValueChange={(v) => set("llm_provider", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="openai">OpenAI</SelectItem><SelectItem value="anthropic">Anthropic</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Model</Label>
              <Select value={form.llm_model || "gpt-4o"} onValueChange={(v) => set("llm_model", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="gpt-4o">GPT-4o</SelectItem>
                  <SelectItem value="gpt-4o-mini">GPT-4o Mini</SelectItem>
                  <SelectItem value="claude-sonnet-4-20250514">Claude Sonnet 4</SelectItem>
                  <SelectItem value="claude-haiku-4-5-20251001">Claude Haiku 4.5</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>OpenAI API key {ws?.openai_configured && <Badge variant="secondary" className="ml-1 text-[10px]">Configured</Badge>}</Label>
              <Input type="password" value={form.openai_api_key || ""} onChange={(e) => set("openai_api_key", e.target.value)} placeholder="sk-..." />
            </div>
            <div className="space-y-2">
              <Label>Anthropic API key {ws?.anthropic_configured && <Badge variant="secondary" className="ml-1 text-[10px]">Configured</Badge>}</Label>
              <Input type="password" value={form.anthropic_api_key || ""} onChange={(e) => set("anthropic_api_key", e.target.value)} placeholder="sk-ant-..." />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
