const slides=[...document.querySelectorAll('.hero-slide')];
const dotsBox=document.getElementById('dots');
let index=0;
const interval=30000;
let timer;

slides.forEach((_,i)=>{
  const d=document.createElement('button');
  d.className='dot'+(i===0?' active':'');
  d.setAttribute('aria-label','Slide '+(i+1));
  d.onclick=()=>{go(i);restart()};
  dotsBox.appendChild(d);
});
const dots=[...document.querySelectorAll('.dot')];

function go(n){
  slides[index].classList.remove('active');
  dots[index].classList.remove('active');
  index=(n+slides.length)%slides.length;
  slides[index].classList.add('active');
  dots[index].classList.add('active');
}
function next(){go(index+1)}
function prev(){go(index-1)}
function restart(){clearInterval(timer);timer=setInterval(next,interval)}

document.getElementById('next').onclick=()=>{next();restart()};
document.getElementById('prev').onclick=()=>{prev();restart()};

// Touch swipe
let startX=0,startY=0;
const carousel=document.getElementById('heroCarousel');
carousel.addEventListener('touchstart',e=>{
  startX=e.changedTouches[0].clientX; startY=e.changedTouches[0].clientY;
},{passive:true});
carousel.addEventListener('touchend',e=>{
  const dx=e.changedTouches[0].clientX-startX;
  const dy=e.changedTouches[0].clientY-startY;
  if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)){
    dx<0?next():prev(); restart();
  }
},{passive:true});

// Mouse drag on desktop
let downX=null;
carousel.addEventListener('mousedown',e=>downX=e.clientX);
carousel.addEventListener('mouseup',e=>{
  if(downX===null)return;
  const dx=e.clientX-downX;
  if(Math.abs(dx)>60){dx<0?next():prev();restart()}
  downX=null;
});
carousel.addEventListener('mouseleave',()=>downX=null);

restart();

// All Courses dropdown: the same courses are listed in the View All Courses section below.
const coursesBtn = document.getElementById('coursesBtn');
const courseDropdown = document.getElementById('courseDropdown');
const viewCoursesBtn = document.getElementById('viewCoursesBtn');

coursesBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const open = courseDropdown.classList.toggle('open');
  coursesBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.courses-wrap')) {
    courseDropdown.classList.remove('open');
    coursesBtn.setAttribute('aria-expanded', 'false');
  }
});

document.querySelectorAll('.course-dropdown a').forEach(link => {
  link.addEventListener('click', () => {
    courseDropdown.classList.remove('open');
    coursesBtn.setAttribute('aria-expanded', 'false');
  });
});

if(viewCoursesBtn) viewCoursesBtn.addEventListener('click', () => {
  document.getElementById('courses').scrollIntoView({behavior:'smooth', block:'start'});
});


// Connected multi-user trainee onboarding + dashboard
const loginModal = document.getElementById('loginModal');
const loginBtn = document.getElementById('loginBtn');
const modalClose = document.getElementById('modalClose');
const toast = document.getElementById('toast');

const profileModal = document.getElementById('profileModal');
const profileClose = document.getElementById('profileClose');
const profileForm = document.getElementById('traineeProfileForm');
const formBack = document.getElementById('formBack');
const formNext = document.getElementById('formNext');
const formSubmit = document.getElementById('formSubmit');
const stepCount = document.getElementById('stepCount');
const traineeDashboard = document.getElementById('traineeDashboard');
const mainContent = document.querySelector('main');
const footer = document.querySelector('footer');
const backHome = document.getElementById('backHome');
const dashboardNav = document.getElementById('dashboardNav');
const switchUser = document.getElementById('switchUser');

let currentStep = 1;
const totalSteps = 5;
let currentUser = null;

function getUsers(){
  try { return JSON.parse(localStorage.getItem('capacityConnectUsers') || '[]'); }
  catch { return []; }
}
function saveUsers(users){
  localStorage.setItem('capacityConnectUsers', JSON.stringify(users));
}
function openLogin(){
  loginModal.classList.add('show');
  loginModal.setAttribute('aria-hidden','false');
}
function closeLogin(){
  loginModal.classList.remove('show');
  loginModal.setAttribute('aria-hidden','true');
}
function openProfile(existing=null){
  closeLogin();
  currentStep = 1;
  profileForm.reset();
  if(existing){
    Object.entries(existing).forEach(([key,val])=>{
      const el = profileForm.elements[key];
      if(el) el.value = val ?? '';
    });
  }
  updateFormStep();
  profileModal.classList.add('show');
  profileModal.setAttribute('aria-hidden','false');
  document.body.classList.add('modal-open');
}
function closeProfile(){
  profileModal.classList.remove('show');
  profileModal.setAttribute('aria-hidden','true');
  document.body.classList.remove('modal-open');
}
function showToast(message){
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(()=>toast.classList.remove('show'), 2200);
}
function updateFormStep(){
  document.querySelectorAll('.form-step').forEach(s=>s.classList.toggle('active', Number(s.dataset.formStep)===currentStep));
  document.querySelectorAll('.stepper .step').forEach(s=>{
    const n=Number(s.dataset.step);
    s.classList.toggle('active', n===currentStep);
    s.classList.toggle('done', n<currentStep);
  });
  stepCount.textContent = `Step ${currentStep} of ${totalSteps}`;
  formBack.disabled = currentStep === 1;
  formNext.hidden = currentStep === totalSteps;
  formSubmit.hidden = currentStep !== totalSteps;
}
function validateStep(){
  const section = document.querySelector(`.form-step[data-form-step="${currentStep}"]`);
  const required = section.querySelectorAll('[required]');
  for(const input of required){
    if(!input.value.trim()){
      input.focus();
      input.classList.add('invalid');
      setTimeout(()=>input.classList.remove('invalid'), 900);
      showToast('Please complete the required fields.');
      return false;
    }
  }
  return true;
}
function formDataObject(){
  const fd = new FormData(profileForm);
  const data = {};
  fd.forEach((v,k)=>data[k]=String(v).trim());
  data.id = currentUser?.id || `CC-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
  data.createdAt = currentUser?.createdAt || new Date().toISOString();
  return data;
}
function calculateCompletion(user){
  const fields = ['fullName','email','phone','location','qualification','college','branch','year','technicalSkills','softSkills','programming','interests','experience','projects','certifications','courses','careerGoal'];
  const filled = fields.filter(k => user[k] && user[k].trim()).length;
  return Math.max(35, Math.min(100, Math.round(filled / fields.length * 100)));
}
function renderDashboard(user){
  currentUser = user;
  const name = user.fullName || 'Trainee';
  const completion = calculateCompletion(user);
  const initials = name.split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase();

  const setText=(id,value)=>{const el=document.getElementById(id); if(el) el.textContent=value || '—';};
  setText('dashName', name);
  setText('welcomeName', name.split(/\s+/)[0]);
  setText('dashAvatar', initials);
  setText('profileCompletionText', `${completion}%`);
  setText('completionRingText', `${completion}%`);
  setText('profileName', name);
  setText('profileEmail', user.email);
  setText('profilePhone', user.phone);
  setText('profileLocation', user.location);
  setText('profileQualification', user.qualification);
  setText('profileCollege', [user.college,user.branch].filter(Boolean).join(' • '));
  setText('profileSkills', [user.programming,user.technicalSkills].filter(Boolean).join(' • '));
  setText('profileExperience', user.experience || 'Student / Fresher');
  setText('profileInterests', user.interests);
  setText('profileCareer', user.careerGoal);

  const ring = document.querySelector('.completion-ring');
  if(ring) ring.style.setProperty('--completion', `${completion * 3.6}deg`);
  const progress = document.querySelector('.completion + * .big-progress i');
  if(progress) progress.style.width = `${completion}%`;

  if(mainContent) mainContent.hidden = true;
  if(footer) footer.hidden = true;
  if(traineeDashboard) traineeDashboard.hidden = false;
  window.scrollTo({top:0,behavior:'smooth'});
}
function showHome(){
  if(traineeDashboard) traineeDashboard.hidden = true;
  if(mainContent) mainContent.hidden = false;
  if(footer) footer.hidden = false;
  window.scrollTo({top:0,behavior:'smooth'});
}
function startTrainee(){
  const users = getUsers();
  // New trainee always gets the onboarding form; returning profiles can be edited via Switch User.
  openProfile();
}

loginBtn?.addEventListener('click', openLogin);
modalClose?.addEventListener('click', closeLogin);
loginModal?.addEventListener('click', e=>{if(e.target===loginModal)closeLogin();});
profileClose?.addEventListener('click', closeProfile);
profileModal?.addEventListener('click', e=>{if(e.target===profileModal)closeProfile();});

document.addEventListener('keydown', e=>{
  if(e.key==='Escape'){closeLogin();closeProfile();}
});

document.querySelectorAll('.role-login').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    const role = btn.dataset.role;
    if(role === 'Trainee'){ startTrainee(); return; }
    closeLogin();
    showToast(`${role} module selected`);
  });
});

formNext.addEventListener('click', ()=>{
  if(!validateStep()) return;
  if(currentStep < totalSteps){ currentStep++; updateFormStep(); }
});
formBack.addEventListener('click', ()=>{
  if(currentStep > 1){ currentStep--; updateFormStep(); }
});
profileForm.addEventListener('submit', e=>{
  e.preventDefault();
  if(!validateStep()) return;
  const data = formDataObject();
  const users = getUsers();
  const idx = users.findIndex(u=>u.email.toLowerCase()===data.email.toLowerCase());
  if(idx>=0) users[idx] = {...users[idx], ...data};
  else users.push(data);
  saveUsers(users);
  closeProfile();
  renderDashboard(data);
  showToast(`Welcome ${data.fullName}! Your personal dashboard is ready.`);
});

document.querySelectorAll('.role-card').forEach(card=>{
  const label=card.querySelector('b');
  const button=card.querySelector('button');
  if(label && label.textContent.trim()==='Trainee' && button){
    button.addEventListener('click', startTrainee);
  }
});
backHome?.addEventListener('click', showHome);
dashboardNav?.addEventListener('click', e=>{
  e.preventDefault();
  if(currentUser) renderDashboard(currentUser);
  else openLogin();
});
switchUser?.addEventListener('click', ()=>{
  const users = getUsers();
  if(!users.length){ startTrainee(); return; }
  const options = users.map((u,i)=>`${i+1}. ${u.fullName} (${u.email})`).join('\n');
  const choice = prompt(`Saved trainee profiles:\n\n${options}\n\nEnter profile number to open, or Cancel to create a new trainee.`);
  if(choice === null){ startTrainee(); return; }
  const index = Number(choice)-1;
  if(users[index]) renderDashboard(users[index]);
  else showToast('Invalid profile number.');
});

// Dashboard profile edit.
document.querySelectorAll('#traineeDashboard .panel-head button').forEach(btn=>{
  if(btn.textContent.trim()==='Edit Profile'){
    btn.addEventListener('click', ()=>openProfile(currentUser));
  }
});

const dashViewCourses = document.querySelector('#myCourses .panel-head button');
if(dashViewCourses){
  dashViewCourses.addEventListener('click', ()=>{
    showHome();
    setTimeout(()=>document.getElementById('courses')?.scrollIntoView({behavior:'smooth',block:'start'}), 50);
  });
}

// ===== TRAINER MODULE: registration + personal dashboard =====
const trainerModal = document.getElementById('trainerModal');
const trainerClose = document.getElementById('trainerClose');
const trainerForm = document.getElementById('trainerProfileForm');
const trainerBackBtn = document.getElementById('trainerBack');
const trainerNextBtn = document.getElementById('trainerNext');
const trainerSubmitBtn = document.getElementById('trainerSubmit');
const trainerStepCount = document.getElementById('trainerStepCount');
const trainerDashboard = document.getElementById('trainerDashboard');
const trainerBackHome = document.getElementById('trainerBackHome');
const switchTrainerBtn = document.getElementById('switchTrainer');
const editTrainerBtn = document.getElementById('editTrainer');
let trainerStep = 1;
let currentTrainer = null;
const trainerTotalSteps = 5;

function getTrainers(){try{return JSON.parse(localStorage.getItem('capacityConnectTrainers')||'[]')}catch{return[]}}
function saveTrainers(v){localStorage.setItem('capacityConnectTrainers',JSON.stringify(v))}
function openTrainerModal(existing=null){
  closeLogin(); closeProfile(); trainerForm.reset(); trainerStep=1;
  if(existing) Object.entries(existing).forEach(([k,v])=>{const el=trainerForm.elements[k];if(el)el.value=v??''});
  updateTrainerStep(); trainerModal.classList.add('show'); trainerModal.setAttribute('aria-hidden','false'); document.body.classList.add('modal-open');
}
function closeTrainerModal(){trainerModal.classList.remove('show');trainerModal.setAttribute('aria-hidden','true');document.body.classList.remove('modal-open')}
function updateTrainerStep(){
  document.querySelectorAll('.trainer-stepper .step').forEach(s=>{const n=Number(s.dataset.tstep);s.classList.toggle('active',n===trainerStep);s.classList.toggle('done',n<trainerStep)});
  document.querySelectorAll('#trainerProfileForm .form-step').forEach(s=>s.classList.toggle('active',Number(s.dataset.trainerStep)===trainerStep));
  trainerStepCount.textContent=`Step ${trainerStep} of ${trainerTotalSteps}`; trainerBackBtn.disabled=trainerStep===1; trainerNextBtn.hidden=trainerStep===trainerTotalSteps; trainerSubmitBtn.hidden=trainerStep!==trainerTotalSteps;
}
function validateTrainerStep(){const sec=document.querySelector(`#trainerProfileForm .form-step[data-trainer-step="${trainerStep}"]`);for(const el of sec.querySelectorAll('[required]')){if(!el.value.trim()){el.focus();el.classList.add('invalid');setTimeout(()=>el.classList.remove('invalid'),900);showToast('Please complete the required fields.');return false}}return true}
function trainerData(){const fd=new FormData(trainerForm),d={};fd.forEach((v,k)=>d[k]=String(v).trim());d.id=currentTrainer?.id||`TR-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;return d}
function renderTrainerDashboard(t){
  currentTrainer=t;const name=t.fullName||'Trainer';const initials=name.split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase();
  const set=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v||'—'};
  set('trainerAvatar',initials);set('trainerDashName',name);set('trainerWelcomeName',name.split(/\s+/)[0]);set('trainerProfileName',name);set('trainerProfileEmail',t.email);set('trainerProfilePhone',t.phone);set('trainerProfileQualification',t.qualification);set('trainerProfileOrg',t.organization);set('trainerProfileRole',t.role);set('trainerProfileExpertise',[t.teachingAreas,t.technicalExpertise].filter(Boolean).join(' • '));set('trainerProfileExperience',[t.yearsExperience,t.trainingExperience].filter(Boolean).join(' • '));
  if(mainContent)mainContent.hidden=true;if(footer)footer.hidden=true;if(traineeDashboard)traineeDashboard.hidden=true;if(trainerDashboard)trainerDashboard.hidden=false;window.scrollTo({top:0,behavior:'smooth'});
}
function showTrainerHome(){if(trainerDashboard)trainerDashboard.hidden=true;if(mainContent)mainContent.hidden=false;if(footer)footer.hidden=false;window.scrollTo({top:0,behavior:'smooth'})}
function startTrainer(){openTrainerModal()}

document.querySelectorAll('.role-login').forEach(btn=>{if(btn.dataset.role==='Trainer')btn.addEventListener('click',startTrainer)});
// Role-card button for Trainer is wired even if its button has no class.
document.querySelectorAll('.role-card').forEach(card=>{const b=card.querySelector('b');const btn=card.querySelector('button');if(b&&b.textContent.trim()==='Trainer'&&btn)btn.addEventListener('click',startTrainer)});
trainerClose?.addEventListener('click',closeTrainerModal);trainerModal?.addEventListener('click',e=>{if(e.target===trainerModal)closeTrainerModal()});
trainerNextBtn?.addEventListener('click',()=>{if(!validateTrainerStep())return;if(trainerStep<trainerTotalSteps){trainerStep++;updateTrainerStep()}});
trainerBackBtn?.addEventListener('click',()=>{if(trainerStep>1){trainerStep--;updateTrainerStep()}});
trainerForm?.addEventListener('submit',e=>{e.preventDefault();if(!validateTrainerStep())return;const d=trainerData(),all=getTrainers(),i=all.findIndex(x=>x.email.toLowerCase()===d.email.toLowerCase());if(i>=0)all[i]={...all[i],...d};else all.push(d);saveTrainers(all);closeTrainerModal();renderTrainerDashboard(d);showToast(`Welcome ${d.fullName}! Your trainer dashboard is ready.`)});
editTrainerBtn?.addEventListener('click',()=>{if(currentTrainer)openTrainerModal(currentTrainer)});
trainerBackHome?.addEventListener('click',showTrainerHome);
switchTrainerBtn?.addEventListener('click',()=>{const all=getTrainers();if(!all.length){startTrainer();return}const options=all.map((u,i)=>`${i+1}. ${u.fullName} (${u.email})`).join('\n');const choice=prompt(`Saved trainer profiles:\n\n${options}\n\nEnter profile number to open, or Cancel to create a new trainer.`);if(choice===null){startTrainer();return}const i=Number(choice)-1;if(all[i])renderTrainerDashboard(all[i]);else showToast('Invalid profile number.')});

// ===== ADMIN ROLE-BASED LOGIN =====
const adminLoginModal = document.getElementById('adminLoginModal');
const adminLoginClose = document.getElementById('adminLoginClose');
const adminLoginForm = document.getElementById('adminLoginForm');
const adminUsername = document.getElementById('adminUsername');
const adminPassword = document.getElementById('adminPassword');
const toggleAdminPassword = document.getElementById('toggleAdminPassword');
const forgotAdminPassword = document.getElementById('forgotAdminPassword');
const adminDashboard = document.getElementById('adminDashboard');
const adminBackHome = document.getElementById('adminBackHome');
const adminLogout = document.getElementById('adminLogout');

function openAdminLogin(){
  closeLogin(); closeProfile(); closeTrainerModal();
  adminLoginModal.classList.add('show');
  adminLoginModal.setAttribute('aria-hidden','false');
  document.body.classList.add('modal-open');
  setTimeout(()=>adminUsername?.focus(),80);
}
function closeAdminLogin(){
  adminLoginModal.classList.remove('show');
  adminLoginModal.setAttribute('aria-hidden','true');
  document.body.classList.remove('modal-open');
}
function showAdminDashboard(){
  closeAdminLogin();
  if(mainContent) mainContent.hidden=true;
  if(footer) footer.hidden=true;
  if(traineeDashboard) traineeDashboard.hidden=true;
  if(trainerDashboard) trainerDashboard.hidden=true;
  if(adminDashboard) adminDashboard.hidden=false;
  window.scrollTo({top:0,behavior:'smooth'});
}
function showAdminHome(){
  if(adminDashboard) adminDashboard.hidden=true;
  if(mainContent) mainContent.hidden=false;
  if(footer) footer.hidden=false;
  window.scrollTo({top:0,behavior:'smooth'});
}

// Admin button in the role-selection modal.
document.querySelectorAll('.role-login[data-role="Admin"]').forEach(btn=>{
  btn.addEventListener('click', openAdminLogin);
});
// Admin role card on the home page.
document.querySelectorAll('.role-card').forEach(card=>{
  const label=card.querySelector('b');
  const button=card.querySelector('button');
  if(label && label.textContent.trim()==='Admin' && button) button.addEventListener('click',openAdminLogin);
});
adminLoginClose?.addEventListener('click',closeAdminLogin);
adminLoginModal?.addEventListener('click',e=>{if(e.target===adminLoginModal)closeAdminLogin()});
toggleAdminPassword?.addEventListener('click',()=>{
  const isPassword=adminPassword.type==='password';
  adminPassword.type=isPassword?'text':'password';
  toggleAdminPassword.textContent=isPassword?'Hide':'Show';
});
forgotAdminPassword?.addEventListener('click',()=>showToast('For this demo, use the authorized admin credentials shown below.'));
adminLoginForm?.addEventListener('submit',e=>{
  e.preventDefault();
  const username=adminUsername.value.trim().toLowerCase();
  const password=adminPassword.value;
  const valid=(username==='admin@capacityconnect.com'||username==='admin') && password==='Admin@123';
  if(!valid){
    adminUsername.classList.add('invalid'); adminPassword.classList.add('invalid');
    setTimeout(()=>{adminUsername.classList.remove('invalid');adminPassword.classList.remove('invalid')},900);
    showToast('Invalid admin credentials.');
    return;
  }
  sessionStorage.setItem('capacityConnectAdmin','true');
  showAdminDashboard();
  showToast('Admin login successful.');
});
adminBackHome?.addEventListener('click',showAdminHome);
adminLogout?.addEventListener('click',()=>{sessionStorage.removeItem('capacityConnectAdmin');showAdminHome();showToast('Admin logged out.');});

// Allow the Dashboard nav to reopen the active admin workspace.
if(dashboardNav){
  dashboardNav.addEventListener('click',e=>{
    if(sessionStorage.getItem('capacityConnectAdmin')==='true'){
      e.preventDefault(); showAdminDashboard();
    }
  });
}
