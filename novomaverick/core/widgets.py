"""
core/widgets.py
Widget visual para o campo color_images do Produto.
"""

import json
from django import forms
from django.utils.safestring import mark_safe


class ColorImagesWidget(forms.Widget):

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

    def render(self, name, value, attrs=None, renderer=None):
        # Valor atual vindo do banco
        current = {}
        if value and value != 'null':
            try:
                current = json.loads(value) if isinstance(value, str) else value
                if not isinstance(current, dict):
                    current = {}
            except (json.JSONDecodeError, TypeError):
                current = {}

        current_json = json.dumps(current, ensure_ascii=False)
        hidden_value = json.dumps(current, ensure_ascii=False).replace('"', '&quot;')

        # HTML e JS construídos por concatenação simples — sem f-string —
        # para não conflitar com as chaves {} do JavaScript.
        html = (
            '<div style="background:#0d0d0d;border:1px solid #1c1c1c;padding:20px;font-family:\'Barlow Condensed\',sans-serif;">'

            # campo hidden
            '<input type="hidden" name="' + name + '" id="id_' + name + '" value="' + hidden_value + '">'

            # cabecalho
            '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid #1c1c1c;">'
            '<span style="color:#777;font-size:11px;letter-spacing:3px;text-transform:uppercase;">Imagens por Cor</span>'
            '<span style="color:#555;font-size:12px;">Preencha <strong style="color:#c80018;">Cores disponíveis</strong> acima e clique em <strong style="color:#c80018;">Sincronizar</strong></span>'
            '</div>'

            # botao sincronizar
            '<button type="button" onclick="mav_syncColorRows()" '
            'style="background:#c80018;border:none;color:#fff;font-family:\'Barlow Condensed\',sans-serif;'
            'font-weight:700;font-size:12px;letter-spacing:3px;text-transform:uppercase;'
            'padding:10px 22px;cursor:pointer;margin-bottom:20px;" '
            'onmouseover="this.style.background=\'#a50014\'" '
            'onmouseout="this.style.background=\'#c80018\'">Sincronizar cores</button>'

            # grade
            '<div id="mav_color_rows" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:14px;"></div>'
            '<p id="mav_color_empty" style="color:#444;font-size:13px;margin-top:8px;display:none;">'
            'Nenhuma cor ainda. Preencha "Cores disponíveis" e clique em Sincronizar.</p>'
            '</div>'

            '<script>'
            'var mav_colorData = ' + current_json + ';'
            'var mav_fieldName = "' + name + '";'

            'function mav_persist() {'
            '  document.getElementById("id_" + mav_fieldName).value = JSON.stringify(mav_colorData);'
            '}'

            'function mav_getColors() {'
            '  var f = document.querySelector("[name=colors_available]");'
            '  if (!f || !f.value.trim()) return [];'
            '  return f.value.split(",").map(function(c){ return c.trim(); }).filter(Boolean);'
            '}'

            'function mav_escHtml(s) {'
            '  return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");'
            '}'

            'function mav_renderCard(cor) {'
            '  var imgUrl = mav_colorData[cor] || "";'
            '  var safeId = "mav_ci_" + cor.replace(/[^a-zA-Z0-9]/g,"_");'
            '  var card = document.createElement("div");'
            '  card.style.cssText = "background:#111;border:1px solid #1c1c1c;padding:14px;display:flex;flex-direction:column;align-items:center;gap:10px;";'
            '  var preview = document.createElement("div");'
            '  preview.id = safeId + "_preview";'
            '  preview.style.cssText = "width:100%;height:120px;border:1px solid #1c1c1c;display:flex;align-items:center;justify-content:center;background:#080808;overflow:hidden;";'
            '  preview.innerHTML = imgUrl ? \'<img src="\' + mav_escHtml(imgUrl) + \'" style="max-width:100%;max-height:100%;object-fit:contain;">\' : \'<span style="color:#333;font-size:28px;">foto</span>\';'
            '  var label = document.createElement("span");'
            '  label.textContent = cor;'
            '  label.style.cssText = "color:#ebebeb;font-size:14px;font-weight:700;letter-spacing:1px;text-transform:uppercase;";'
            '  var urlInput = document.createElement("input");'
            '  urlInput.type = "text";'
            '  urlInput.placeholder = "/media/produtos/...";'
            '  urlInput.value = imgUrl;'
            '  urlInput.id = safeId + "_url";'
            '  urlInput.style.cssText = "background:#000;border:1px solid #242424;color:#ebebeb;font-family:monospace;font-size:11px;padding:6px 8px;width:100%;box-sizing:border-box;";'
            '  urlInput.addEventListener("input", (function(c, sid) {'
            '    return function() {'
            '      mav_colorData[c] = this.value; mav_persist();'
            '      var p = document.getElementById(sid + "_preview");'
            '      p.innerHTML = this.value ? \'<img src="\' + mav_escHtml(this.value) + \'" style="max-width:100%;max-height:100%;object-fit:contain;">\' : \'<span style="color:#333;font-size:28px;">foto</span>\';'
            '    };'
            '  })(cor, safeId));'
            '  var fileInput = document.createElement("input");'
            '  fileInput.type = "file"; fileInput.accept = "image/*"; fileInput.style.display = "none";'
            '  fileInput.addEventListener("change", (function(c, sid) {'
            '    return function() { if (this.files && this.files[0]) mav_uploadImage(c, this.files[0], sid); };'
            '  })(cor, safeId));'
            '  var uploadBtn = document.createElement("button");'
            '  uploadBtn.type = "button"; uploadBtn.textContent = "Upload imagem";'
            '  uploadBtn.style.cssText = "background:transparent;border:1px solid #2a2a2a;color:#c0c0c0;font-family:\'Barlow Condensed\',sans-serif;font-size:12px;letter-spacing:2px;text-transform:uppercase;padding:7px 14px;cursor:pointer;width:100%;";'
            '  uploadBtn.addEventListener("mouseover", function(){ this.style.borderColor="#c80018"; this.style.color="#c80018"; });'
            '  uploadBtn.addEventListener("mouseout",  function(){ this.style.borderColor="#2a2a2a"; this.style.color="#c0c0c0"; });'
            '  uploadBtn.addEventListener("click", (function(fi){ return function(){ fi.click(); }; })(fileInput));'
            '  var spinner = document.createElement("span");'
            '  spinner.id = safeId + "_spinner";'
            '  spinner.style.cssText = "color:#c80018;font-size:12px;display:none;";'
            '  spinner.textContent = "Enviando...";'
            '  card.appendChild(preview); card.appendChild(label); card.appendChild(urlInput);'
            '  card.appendChild(fileInput); card.appendChild(uploadBtn); card.appendChild(spinner);'
            '  return card;'
            '}'

            'function mav_uploadImage(cor, file, safeId) {'
            '  var spinner = document.getElementById(safeId + "_spinner");'
            '  if (spinner) spinner.style.display = "inline";'
            '  var fd = new FormData();'
            '  fd.append("image", file);'
            '  var csrf = document.querySelector("[name=csrfmiddlewaretoken]");'
            '  if (csrf) fd.append("csrfmiddlewaretoken", csrf.value);'
            '  fetch("/admin/core/produto/upload-color-image/", { method:"POST", body:fd, credentials:"same-origin" })'
            '  .then(function(r){ return r.json(); })'
            '  .then(function(data){'
            '    if (spinner) spinner.style.display = "none";'
            '    if (data.url) {'
            '      mav_colorData[cor] = data.url; mav_persist();'
            '      var p = document.getElementById(safeId + "_preview");'
            '      if (p) p.innerHTML = \'<img src="\' + mav_escHtml(data.url) + \'" style="max-width:100%;max-height:100%;object-fit:contain;">\';'
            '      var u = document.getElementById(safeId + "_url");'
            '      if (u) u.value = data.url;'
            '    } else { alert("Erro no upload: " + (data.error || "desconhecido")); }'
            '  })'
            '  .catch(function(e){ if (spinner) spinner.style.display="none"; alert("Erro de rede: "+e); });'
            '}'

            'function mav_syncColorRows() {'
            '  var cores = mav_getColors();'
            '  var container = document.getElementById("mav_color_rows");'
            '  var empty = document.getElementById("mav_color_empty");'
            '  container.innerHTML = "";'
            '  if (!cores.length) { empty.style.display = "block"; return; }'
            '  empty.style.display = "none";'
            '  var novo = {};'
            '  cores.forEach(function(cor){ novo[cor] = mav_colorData[cor] || ""; });'
            '  mav_colorData = novo; mav_persist();'
            '  cores.forEach(function(cor){ container.appendChild(mav_renderCard(cor)); });'
            '}'

            'document.addEventListener("DOMContentLoaded", function(){ mav_syncColorRows(); });'
            '</script>'
        )

        return mark_safe(html)

    def value_from_datadict(self, data, files, name):
        return data.get(name, '{}')


class ColorImagesField(forms.CharField):
    widget = ColorImagesWidget

    def __init__(self, *args, **kwargs):
        kwargs.setdefault('required', False)
        super().__init__(*args, **kwargs)

    def to_python(self, value):
        if not value:
            return {}
        if isinstance(value, dict):
            return value
        try:
            parsed = json.loads(value)
            return parsed if isinstance(parsed, dict) else {}
        except (json.JSONDecodeError, TypeError):
            return {}

    def prepare_value(self, value):
        if isinstance(value, dict):
            return json.dumps(value, ensure_ascii=False)
        return value or '{}'