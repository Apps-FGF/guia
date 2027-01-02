"""Gera os três modelos da ficha de treino (.xlsx). Uso: pip install openpyxl; python3 modelos/gerar.py
As listas saem de modulos/ginga-treino-cadastro.js. Mudou uma coluna? Mude também COLUNAS_FICHA, em modulos/ginga-ficha.js."""
import pathlib, re
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation

AQUI = pathlib.Path(__file__).parent
JS = (AQUI.parent / 'modulos' / 'ginga-treino-cadastro.js').read_text(encoding='utf8')
def lista(nome): return re.findall(r"'([^']+)'", re.search(r'const ' + nome + r' = \[(.*?)\];', JS, re.S).group(1))
LISTAS = {'Dia': lista('DIAS_DA_SEMANA'), 'Grupo muscular': lista('GRUPOS_MUSCULARES'), 'Equipamento': lista('EQUIPAMENTOS'), 'Nível': lista('NIVEIS_EXERCICIO'), 'Pegada': lista('PEGADAS'), 'Favorito': ['Sim']}
# título, largura, grupo: 1 = o que a ficha pede, 2 = opcional do treino, 3 = opcional do cadastro do exercício
COLUNAS = [('Semana', 9, 1), ('Dia', 11, 1), ('Treino', 24, 1), ('Exercício', 30, 1), ('Séries', 8, 1), ('Repetições ou tempo', 15, 1),
           ('Carga (kg)', 14, 2), ('Descanso', 12, 2), ('Séries de aquecimento', 14, 2), ('Observação', 44, 2),
           ('Grupo muscular', 16, 3), ('Equipamento', 20, 3), ('Variação / posição', 18, 3), ('Nível', 14, 3), ('Pegada', 12, 3), ('Favorito', 10, 3)]
FUNDO, LETRA = {1: '1B7F4C', 2: 'D9D9DE', 3: 'CFE8DA'}, {1: 'FFFFFF', 2: '1C1C1E', 3: '1C1C1E'}
FORA = {'diaria': ['Semana', 'Dia'], 'semanal': ['Semana'], 'mensal': []}
CENTRO = {'Semana', 'Séries', 'Repetições ou tempo', 'Carga (kg)', 'Descanso', 'Séries de aquecimento', 'Favorito'}
EXEMPLO = [dict(Semana='1', Dia='Segunda', Treino='Superior', **{'Exercício': 'Supino reto', 'Séries': '3', 'Repetições ou tempo': '8 a 10', 'Carga (kg)': '20 cada lado', 'Descanso': '2 min', 'Séries de aquecimento': '2', 'Observação': 'Parar com 2 repetições sobrando', 'Grupo muscular': 'Peitoral', 'Equipamento': 'Halteres', 'Pegada': 'Pronada', 'Nível': 'Iniciante'}),
           dict(Semana='1', Dia='Segunda', Treino='Superior', **{'Exercício': 'Prancha', 'Séries': '3', 'Repetições ou tempo': '30 a 45 s', 'Descanso': '60 s', 'Grupo muscular': 'Abdômen', 'Equipamento': 'Peso do corpo'}),
           dict(Semana='1', Dia='Quarta', Treino='Cardio leve', **{'Repetições ou tempo': '30 a 45 min', 'Observação': 'Caminhada em ritmo de conversa'})]
TEXTOS = ['Como preencher',
          'Preencha a aba Ficha, uma linha por exercício. A aba Exemplo não é lida.',
          'Verde-escuro é o que a ficha pede. Cinza e verde-claro são opcionais.',
          'Séries: só o número, como 3.',
          'Repetições ou tempo: 10, 8 a 10, 30 a 45 s ou 30 min.',
          'Carga: 40 ou 30 cada lado. Em branco, o app usa a última que você fez.',
          'Descanso: 90 s ou 2 a 3 min.',
          'Observação: o que mais importar, como repetições sobrando ou ajuste da máquina.',
          'Verde-claro é o cadastro do exercício. Basta preencher uma vez, mesmo que ele apareça em mais de um treino. Exercício que você já tem no app não muda.',
          'Cardio: deixe Exercício e Séries em branco e escreva só o tempo.']
DO_TIPO = {'diaria': ['Os dias da semana em que você faz o treino são escolhidos no app.'],
           'semanal': ['Dia sem linha é descanso.', 'Preencha uma semana só. Quantas semanas são, e o ritmo de cada uma, você escolhe no app.'],
           'mensal': ['Semana: 1, 2, 3… Ponha só as semanas que são diferentes, até 16. O app repete na ordem.', 'Dia sem linha é descanso.']}
LINHA = Border(bottom=Side(style='thin', color='E3E3E8'))

def aba(ws, tipo, linhas, total):
    cols = [c for c in COLUNAS if c[0] not in FORA[tipo]]
    for i, (titulo, largura, g) in enumerate(cols, 1):
        c = ws.cell(1, i, titulo); c.font = Font(name='Arial', size=11, bold=True, color=LETRA[g]); c.fill = PatternFill('solid', fgColor=FUNDO[g])
        c.alignment = Alignment(wrap_text=True, vertical='center', horizontal='center' if titulo in CENTRO else 'left'); ws.column_dimensions[c.column_letter].width = largura
        for n in range(2, total + 2):
            v = linhas[n - 2].get(titulo) if n - 2 < len(linhas) else None
            d = ws.cell(n, i, v or None); d.number_format = '@'; d.font = Font(name='Arial', size=11); d.border = LINHA  # texto: a planilha não transforma 8-10 em data
            d.alignment = Alignment(vertical='center', wrap_text=titulo == 'Observação', horizontal='center' if titulo in CENTRO else 'left')
        if titulo in LISTAS:
            col = 'ABCDEFGHIJ'[list(LISTAS).index(titulo)]
            dv = DataValidation(type='list', formula1=f"Listas!${col}$2:${col}${len(LISTAS[titulo]) + 1}", allow_blank=True, showErrorMessage=True, errorTitle='Ficha', error='Escolha uma opção da lista.')
            ws.add_data_validation(dv); dv.add(f'{c.column_letter}2:{c.column_letter}{total + 1}')
    ws.row_dimensions[1].height = 36; ws.freeze_panes = ws.cell(2, [c[0] for c in cols].index('Exercício') + 2)
    ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0; ws.sheet_properties.pageSetUpPr.fitToPage = True

def ficha(tipo, destino, linhas=(), total=150, exemplo=True):
    wb = Workbook(); aba(wb.active, tipo, list(linhas), total); wb.active.title = 'Ficha'
    if exemplo: aba(wb.create_sheet('Exemplo'), tipo, EXEMPLO[:2] if tipo == 'diaria' else EXEMPLO, 3)
    w = wb.create_sheet('Como preencher'); w.column_dimensions['A'].width = 100
    for i, t in enumerate(TEXTOS[:2 if exemplo else 1] + ([] if exemplo else ['Uma linha por exercício.']) + TEXTOS[2:] + DO_TIPO[tipo], 1):
        c = w.cell(i, 1, t); c.font = Font(name='Arial', size=14 if i == 1 else 11, bold=i == 1); c.alignment = Alignment(wrap_text=True, vertical='center')
    l = wb.create_sheet('Listas')
    for j, (titulo, op) in enumerate(LISTAS.items(), 1):
        for i, t in enumerate([titulo] + op, 1): l.cell(i, j, t).font = Font(name='Arial', size=11, bold=i == 1)
        l.column_dimensions['ABCDEFGHIJ'[j - 1]].width = 26
    wb.save(destino)

if __name__ == '__main__':
    for t in FORA: ficha(t, AQUI / f'ficha-{t}.xlsx')
