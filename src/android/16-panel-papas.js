// En la edición Android los ajustes solo controlan sonido, vibración y privacidad.
function renderSettings(){
  $('#pEnglish').textContent=save.noEnglish?'Activar inglés':'Desactivar inglés';
  $('#pHaptic').textContent=save.noHaptic?'Activar vibración':'Desactivar vibración';
}
$('#gear').setAttribute('aria-label','Ajustes y privacidad');
$('#gear').addEventListener('click',()=>{
  renderSettings();
  $('#parents').classList.add('show');
});
$('#pClose').addEventListener('click',()=>$('#parents').classList.remove('show'));
$('#pEnglish').addEventListener('click',()=>{save.noEnglish=!save.noEnglish;persist();renderSettings()});
$('#pHaptic').addEventListener('click',()=>{save.noHaptic=!save.noHaptic;persist();renderSettings()});

function gameBack(){
  for(const [dialog,button] of [['parents','pClose'],['mixer','mixClose'],['buy','buyNo'],['win','home2']]){
    if($('#'+dialog).classList.contains('show')){ $('#'+button).click(); return true }
  }
  if($('#eClearNo').getClientRects().length){$('#eClearNo').click();return true}
  if(screen==='game'){goModels();return true}
  if(screen==='editor'||screen==='menu'){show('home');return true}
  return false;
}
