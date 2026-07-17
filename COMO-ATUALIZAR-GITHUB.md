# Como atualizar o Geoportal no GitHub

Este projeto local já está ligado ao repositório:

**https://github.com/pibic-ifg2022/webgisParapua**

Site público: **https://pibic-ifg2022.github.io/webgisParapua/**

## Opção 1 — GitHub Desktop (recomendado)

1. Abra o **GitHub Desktop**
2. Faça login com a conta `pibic-ifg2022` (File → Options → Accounts)
3. File → **Add local repository** → escolha esta pasta:
   `C:\IFG\IFG_dir\Outros\Treinamento_Webgis\Cursos_proj`
4. Depois de editar arquivos:
   - escreva um resumo em **Summary**
   - clique em **Commit to main**
   - clique em **Push origin**

## Opção 2 — Script rápido

1. Edite o projeto normalmente
2. Dê dois cliques em `atualizar-github.bat`
3. Confirme a mensagem do commit

## Opção 3 — Terminal

```powershell
cd C:\IFG\IFG_dir\Outros\Treinamento_Webgis\Cursos_proj
git add .
git commit -m "Descreva a alteração"
git push origin main
```

## Conferir a conexão

```powershell
git remote -v
```

Deve mostrar:

```
origin  https://github.com/pibic-ifg2022/webgisParapua.git (fetch)
origin  https://github.com/pibic-ifg2022/webgisParapua.git (push)
```
