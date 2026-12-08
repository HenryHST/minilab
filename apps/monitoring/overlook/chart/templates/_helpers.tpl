{{/*
Resource name stays "overlook" so a re-render updates the live objects.
*/}}
{{- define "overlook.name" -}}
overlook
{{- end }}

{{- define "overlook.namespace" -}}
{{- .Release.Namespace }}
{{- end }}

{{- define "overlook.labels" -}}
helm.sh/chart: {{ printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" }}
app.kubernetes.io/name: {{ include "overlook.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
app.kubernetes.io/part-of: overlook
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector is immutable on the live Deployment. Keep the pre-Helm label only.
*/}}
{{- define "overlook.selectorLabels" -}}
app: overlook
{{- end }}
