// البيانات الأساسية
let users = JSON.parse(localStorage.getItem("users")) || [];
let projects = JSON.parse(localStorage.getItem("projects")) || [];
let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
let comments = JSON.parse(localStorage.getItem("comments")) || [];
let chats = JSON.parse(localStorage.getItem("chats")) || [];
let files = JSON.parse(localStorage.getItem("files")) || [];
let receipts = JSON.parse(localStorage.getItem("receipts")) || [];
let currentUser = null;
let searchTerm = "";

// إنشاء أونر افتراضي إذا لم يوجد
if (!users.some(u => u.role === "owner")) {
    users.push({ id: 1, name: "admin", role: "owner", email: "admin@system.com" });
    localStorage.setItem("users", JSON.stringify(users));
}

function toggleTheme() {
    if (document.getElementById('theme-toggle').checked)
        document.body.classList.add('night');
    else
        document.body.classList.remove('night');
}

// إشعارات
function notify(msg, type = "success") {
    let n = document.getElementById('notify');
    n.className = "notify" + (type === "error" ? " error" : "");
    n.innerText = msg;
    n.style.display = "block";
    setTimeout(() => { n.style.display = "none"; }, 2300);
}

// تسجيل الدخول فقط
function login() {
    const username = document.getElementById("username").value.trim();
    const role = document.getElementById("role").value;
    let user = users.find(u => u.name === username && u.role === role);
    if (!user) return notify("المستخدم غير موجود! يرجى التواصل مع الأونر لإضافة حسابك.", "error");
    currentUser = user;
    showApp();
}

function showApp() {
    document.getElementById("login-section").style.display = "none";
    document.getElementById("main-app").style.display = "block";
    document.getElementById("user-bar").innerHTML =
        `مرحبًا ${currentUser.name} (${currentUser.role}) <button onclick="logout()">خروج</button>
         <button onclick="toggleTheme()">تغيير الوضع الليلي</button>`;
    renderStats();
    renderSearchBar();
    renderDashboard();
}

function logout() {
    currentUser = null;
    document.getElementById("main-app").style.display = "none";
    document.getElementById("login-section").style.display = "block";
}

// إحصائيات ولوحة تحكم
function renderStats() {
    let stats = `
      <div class="stats-box">
        المشاريع: ${projects.length} |
        المهام: ${tasks.length} |
        المستخدمون: ${users.length} |
        التعليقات: ${comments.length} |
        المحادثات: ${chats.length} |
        الملفات: ${files.length} |
        شهادات الاستلام: ${receipts.length}
      </div>
    `;
    document.getElementById('stats').innerHTML = stats;
}

// بحث وفلترة
function renderSearchBar() {
    let bar = `
      <input type="search" id="searchInput" placeholder="بحث متقدم..." onkeyup="searchChange()">
      <button onclick="clearSearch()">إلغاء البحث</button>
    `;
    document.getElementById('search-bar').innerHTML = bar;
}
function searchChange() {
    searchTerm = document.getElementById("searchInput").value.trim();
    renderDashboard();
}
function clearSearch() {
    searchTerm = "";
    document.getElementById("searchInput").value = "";
    renderDashboard();
}

// لوحة التحكم حسب الدور
function renderDashboard() {
    let dash = document.getElementById("dashboard");
    dash.innerHTML = "";
    if (currentUser.role === "owner") dash.innerHTML += ownerPanel();
    if (currentUser.role === "employee") dash.innerHTML += employeePanel();
    if (currentUser.role === "client") dash.innerHTML += clientPanel();
    dash.innerHTML += renderInbox();
}

// مركز الرسائل والتنبيهات
function renderInbox() {
    let inbox = chats.filter(msg =>
        currentUser.role === "owner" ||
        (msg.userId === currentUser.id) ||
        (msg.projectId && (
            (currentUser.role === "employee" && projects.find(p => p.id === msg.projectId)?.employees.includes(currentUser.id)) ||
            (currentUser.role === "client" && projects.find(p => p.id === msg.projectId)?.clientId === currentUser.id)
        ))
    );
    if (inbox.length === 0) return "";
    return `
      <h3>مركز المحادثات الأخيرة</h3>
      <div class="chat-box">
        ${inbox.slice(-10).map(msg => renderChatMsg(msg)).join('')}
      </div>
    `;
}

// لوحة الأونر: إدارة المستخدمين والمشاريع وكل شيء
function ownerPanel() {
    return `
        <h2>إدارة المستخدمين</h2>
        <button onclick="showUserModal()">إضافة مستخدم جديد</button>
        <div>${users.filter(matchSearchUser).map(u => userCard(u)).join("")}</div>
        <h2>المشاريع</h2>
        <button onclick="showProjectModal()">إضافة مشروع جديد</button>
        <div>${projects.filter(matchSearchProject).map(p => projectCard(p, true)).join("")}</div>
    `;
}
function matchSearchUser(u) {
    if (!searchTerm) return true;
    return (u.name.includes(searchTerm) || u.email?.includes(searchTerm) || u.role.includes(searchTerm));
}
function showUserModal() {
    let modal = `
        <div class="modal">
            <h3>إضافة مستخدم</h3>
            <input type="text" id="new-username" placeholder="اسم المستخدم">
            <select id="new-role">
                <option value="employee">موظف</option>
                <option value="client">عميل</option>
            </select>
            <input type="email" id="new-email" placeholder="البريد الإلكتروني">
            <button onclick="addUser()">إضافة</button>
            <button onclick="closeModal()">إلغاء</button>
        </div>
    `;
    document.getElementById("modals").innerHTML = modal;
}
function closeModal() { document.getElementById("modals").innerHTML = ""; }
function addUser() {
    let name = document.getElementById("new-username").value.trim();
    let role = document.getElementById("new-role").value;
    let email = document.getElementById("new-email").value.trim();
    if (!name) return notify("اسم المستخدم مطلوب", "error");
    if (users.find(u => u.name === name && u.role === role)) return notify("المستخدم موجود بالفعل!", "error");
    let user = { id: Date.now(), name, role, email };
    users.push(user);
    saveData("users");
    closeModal();
    renderDashboard();
    notify("تم إضافة المستخدم بنجاح!");
}
function userCard(u) {
    return `
        <div class="user">
            <b>${u.name}</b> (${u.role}) ${u.email ? ' - ' + u.email : ''}
            ${u.role !== "owner" ? <button onclick="deleteUser(${u.id})">حذف</button> : ""}
        </div>
    `;
}
function deleteUser(id) {
    if (!confirm("تأكيد حذف المستخدم؟")) return;
    users = users.filter(u => u.id !== id);
    saveData("users");
    renderDashboard();
    notify("تم حذف المستخدم!");
}

// شاشة إضافة مشروع
function showProjectModal() {
    let modal = `
        <div class="modal">
            <h3>مشروع جديد</h3>
            <input type="text" id="proj-name" placeholder="اسم المشروع">
            <textarea id="proj-desc" placeholder="وصف المشروع"></textarea>
            <select id="client-select"><option value="">اختر العميل</option>${users.filter(u => u.role === "client").map(u => <option value="${u.id}">${u.name}</option>)}</select>
            <select id="team-select" multiple><option value="">الموظفون</option>${users.filter(u => u.role === "employee").map(u => <option value="${u.id}">${u.name}</option>)}</select>
            <button onclick="addProject()">حفظ</button>
            <button onclick="closeModal()">إلغاء</button>
        </div>
    `;
    document.getElementById("modals").innerHTML = modal;
}
function addProject() {
    let name = document.getElementById("proj-name").value.trim();
    let desc = document.getElementById("proj-desc").value.trim();
    let clientId = document.getElementById("client-select").value;
    let empSelect = document.getElementById("team-select");
    let employees = Array.from(empSelect.selectedOptions).map(o => parseInt(o.value)).filter(Boolean);
    if (!name) return notify("اسم المشروع مطلوب", "error");
    let project = {
        id: Date.now(), name, description: desc,
        ownerId: currentUser.id, employees,
        clientId: clientId ? parseInt(clientId) : null,
        archived: false
    };
    projects.push(project);
    saveData("projects");
    closeModal();
    renderDashboard();
    notify("تم إضافة المشروع!");
}

// بحث المشروع
function matchSearchProject(p) {
    if (!searchTerm) return true;
    let client = users.find(u => u.id === p.clientId);
    let team = users.filter(u => p.employees.includes(u.id));
    return (
        p.name.includes(searchTerm) ||
        p.description?.includes(searchTerm) ||
        client?.name?.includes(searchTerm) ||
        team.some(u => u.name.includes(searchTerm))
    );
}

function projectCard(p, ownerMode = false) {
    let client = users.find(u => u.id === p.clientId);
    let team = users.filter(u => p.employees.includes(u.id));
    let filesHtml = projectFilesHtml(p.id);
    let receiptHtml = receipts.filter(r => r.projectId === p.id).map(r => receiptHtml(r)).join('');
    return `
        <div class="project${p.archived ? ' archived' : ''}">
            <b>${p.name}</b> - ${p.description}<br>
            عميل: ${client ? client.name : "غير محدد"}<br>
            الفريق: ${team.map(u => u.name).join(', ')}<br>
            ${ownerMode ? <button onclick="showTaskModal(${p.id})">إضافة مهمة</button> : ""}
            ${ownerMode ? `<button onclick="deleteProject(${p.id})">حذف المشروع</button>
            <button onclick="archiveProject(${p.id})">${p.archived ? "إلغاء الأرشفة" : "أرشفة"}</button>` : ""}
            <div>${tasks.filter(t => t.projectId === p.id).map(t => taskCard(t, ownerMode)).join("")}</div>
            ${filesHtml}
            <button onclick="showChat(${p.id})">محادثة المشروع</button>
            ${(currentUser.role === "client" && p.clientId === currentUser.id && !receipts.some(r => r.projectId === p.id)) ? <button onclick="showReceiptModal(${p.id})">استلام المشروع</button> : ""}
            ${receiptHtml}
        </div>
    `;
}
function deleteProject(id) {
    if (!confirm("تأكيد حذف المشروع؟")) return;
    projects = projects.filter(p => p.id !== id);
    tasks = tasks.filter(t => t.projectId !== id);
    comments = comments.filter(c => tasks.some(task => task.id === c.taskId));
    chats = chats.filter(chat => chat.projectId !== id);
    files = files.filter(f => f.projectId !== id);
    receipts = receipts.filter(r => r.projectId !== id);
    saveData("projects"); saveData("tasks"); saveData("comments"); saveData("chats"); saveData("files"); saveData("receipts");
    renderDashboard();
    notify("تم حذف المشروع!");
}
function archiveProject(id) {
    let p = projects.find(p => p.id === id);
    p.archived = !p.archived;
    saveData('projects');
    renderDashboard();
    notify(p.archived ? "تم أرشفة المشروع!" : "تم إلغاء الأرشفة!");
}

// شاشة إضافة مهمة
function showTaskModal(projectId) {
    let project = projects.find(p => p.id === projectId);
    let modal = `
        <div class="modal">
            <h3>مهمة جديدة للمشروع: ${project.name}</h3>
            <input type="text" id="task-title" placeholder="عنوان المهمة">
            <textarea id="task-desc" placeholder="وصف المهمة"></textarea>
            <select id="assign-emp"><option value="">اختر موظف</option>${users.filter(u => u.role === "employee").map(u => <option value="${u.id}">${u.name}</option>)}</select>
            <button onclick="addTask(${projectId})">إضافة</button>
            <button onclick="closeModal()">إلغاء</button>
        </div>
    `;
    document.getElementById("modals").innerHTML = modal;
}
function addTask(projectId) {
    let title = document.getElementById("task-title").value.trim();
    let desc = document.getElementById("task-desc").value.trim();
    let empId = document.getElementById("assign-emp").value;
    if (!title) return notify("عنوان المهمة مطلوب", "error");
    let task = {
        id: Date.now(), title, description: desc,
        projectId, assignedTo: empId ? parseInt(empId) : null,
        status: "جديد", archived: false
    };
    tasks.push(task);
    saveData("tasks");
    closeModal();
    renderDashboard();
    notify("تم إضافة المهمة!");
}
function taskCard(t, ownerMode = false) {
    let emp = users.find(u => u.id === t.assignedTo);
    return `
        <div class="task${t.archived ? ' archived' : ''}">
            <b>${t.title}</b> : ${t.description}<br>
            موظف: ${emp ? emp.name : "غير معين"}<br>
            الحالة: <select onchange="changeStatus(${t.id},this.value)" ${ownerMode ? "" : "disabled"}>
                <option ${t.status === "جديد" ? "selected" : ""}>جديد</option>
                <option ${t.status === "جاري" ? "selected" : ""}>جاري</option>
                <option ${t.status === "منجز" ? "selected" : ""}>منجز</option>
            </select>
            <button onclick="showCommentModal(${t.id})">تعليق</button>
            ${ownerMode ? `<button onclick="deleteTask(${t.id})">حذف المهمة</button>
            <button onclick="archiveTask(${t.id})">${t.archived ? "إلغاء الأرشفة" : "أرشفة"}</button>` : ""}
            <div>${comments.filter(c => c.taskId === t.id).map(c => commentCard(c, ownerMode)).join("")}</div>
        </div>
    `;
}
function deleteTask(taskId) {
    if (!confirm("تأكيد حذف المهمة؟")) return;
    tasks = tasks.filter(t => t.id !== taskId);
    comments = comments.filter(c => c.taskId !== taskId);
    saveData("tasks"); saveData("comments");
    renderDashboard();
    notify("تم حذف المهمة!");
}
function archiveTask(id) {
    let t = tasks.find(t => t.id === id);
    t.archived = !t.archived;
    saveData('tasks');
    renderDashboard();
    notify(t.archived ? "تم أرشفة المهمة!" : "تم إلغاء الأرشفة!");
}
function changeStatus(taskId, status) {
    let t = tasks.find(t => t.id === taskId);
    t.status = status;
    saveData("tasks");
    renderDashboard();
    notify("تم تغيير حالة المهمة!");
}

// شاشة تعليق
function showCommentModal(taskId) {
    let modal = `
        <div class="modal">
            <h3>إضافة تعليق</h3>
            <textarea id="comment-text" placeholder="نص التعليق"></textarea>
            <button onclick="addComment(${taskId})">إضافة</button>
            <button onclick="closeModal()">إلغاء</button>
        </div>
    `;
    document.getElementById("modals").innerHTML = modal;
}
function addComment(taskId) {
    let text = document.getElementById("comment-text").value.trim();
    if (!text) return notify("اكتب تعليقًا", "error");
    let comment = {
        id: Date.now(), taskId,
        userId: currentUser.id, text,
        date: new Date().toLocaleString()
    };
    comments.push(comment);
    saveData("comments");
    closeModal();
    renderDashboard();
    notify("تم إضافة التعليق!");
}
function commentCard(c, ownerMode = false) {
    let user = users.find(u => u.id === c.userId);
    return `<div class="comment"><b>${user ? user.name : "؟"}:</b> ${c.text} (${c.date})
    ${ownerMode ? <button onclick="deleteComment(${c.id})">حذف</button> : ""}</div>`;
}
function deleteComment(id) {
    if (!confirm("تأكيد حذف التعليق؟")) return;
    comments = comments.filter(c => c.id !== id);
    saveData("comments");
    renderDashboard();
    notify("تم حذف التعليق!");
}

// لوحة الموظف
function employeePanel() {
    let empProjects = projects.filter(p => p.employees.includes(currentUser.id));
    return `
        <h2>مشاريعي كموظف</h2>
        <div>${empProjects.map(p => projectCard(p)).join("")}</div>
    `;
}

// لوحة العميل
function clientPanel() {
    let cliProjects = projects.filter(p => p.clientId === currentUser.id);
    return `
        <h2>مشاريعي كعميل</h2>
        <div>${cliProjects.map(p => projectCard(p)).join("")}</div>
    `;
}

// ملفات المشروع
function projectFilesHtml(projectId) {
    let pf = files.filter(f => f.projectId === projectId);
    if (pf.length === 0) return `
      <div class="project-files">
        <b>الملفات:</b> لا يوجد ملفات بعد
        ${canUploadFile(projectId) ? `<form onsubmit="uploadFile(event,${projectId})">
        <input type="file" id="proj-file-${projectId}" required>
        <button type="submit">رفع ملف</button>
        </form>`: ""}
      </div>
    `;
    return `
      <div class="project-files">
        <b>الملفات:</b>
        ${pf.map(f => <a class="file-link" href="${f.data}" download="${f.name}">${f.name}</a>).join('')}
        ${canUploadFile(projectId) ? `<form onsubmit="uploadFile(event,${projectId})">
        <input type="file" id="proj-file-${projectId}">
        <button type="submit">رفع ملف</button>
        </form>`: ""}
      </div>
    `;
}
function canUploadFile(projectId) {
    let p = projects.find(pr => pr.id === projectId);
    if (!p) return false;
    if (currentUser.role === "owner") return true;
    if (currentUser.role === "employee" && p.employees.includes(currentUser.id)) return true;
    if (currentUser.role === "client" && p.clientId === currentUser.id) return true;
    return false;
}
function uploadFile(e, projectId) {
    e.preventDefault();
    let input = document.getElementById("proj-file-" + projectId);
    if (!input.files.length) return notify("اختر ملف أولاً", "error");
    let file = input.files[0];
    let reader = new FileReader();
    reader.onload = function (ev) {
        files.push({
            id: Date.now(),
            projectId,
            uploader: currentUser.id,
            name: file.name,
            type: file.type,
            data: ev.target.result,
            date: new Date().toLocaleString()
        });
        saveData("files");
        renderDashboard();
        notify("تم رفع الملف!");
    };
    reader.readAsDataURL(file);
}

// شاشة استلام المشروع للعميل
function showReceiptModal(projectId) {
    let modal = `
        <div class="modal">
            <h3>استلام المشروع</h3>
            <p>هل تريد توثيق استلامك للمشروع؟ سيتم إرسال إشعار للأونر والموظف وسيتم حفظ شهادة الاستلام.</p>
            <button onclick="addReceipt(${projectId})">نعم، أستلم المشروع</button>
            <button onclick="closeModal()">إلغاء</button>
        </div>
    `;
    document.getElementById("modals").innerHTML = modal;
}
function addReceipt(projectId) {
    receipts.push({
        id: Date.now(),
        projectId,
        clientId: currentUser.id,
        date: new Date().toLocaleString(),
        text: "تم استلام المشروع من العميل " + currentUser.name
    });
    saveData("receipts");
    closeModal();
    renderDashboard();
    notify("تم توثيق استلام المشروع!");
}
function receiptHtml(r) {
    let client = users.find(u => u.id === r.clientId);
    return <div class="receipt">شهادة استلام المشروع: ${client ? client.name : "؟"} (${r.date})</div>;
}

// المحادثة داخل المشروع مع رفع ملفات
function showChat(projectId) {
    let project = projects.find(p => p.id === projectId);
    let chatMsgs = chats.filter(c => c.projectId === projectId);
    let canSend = false;
    if (currentUser.role === "owner") canSend = true;
    if (currentUser.role === "employee" && project.employees.includes(currentUser.id)) canSend = true;
    if (currentUser.role === "client" && project.clientId === currentUser.id) canSend = true;
    let modal = `
      <div class="modal">
        <h3>محادثة المشروع: ${project.name}</h3>
        <div class="chat-box" id="chat-box">
          ${chatMsgs.map(msg => renderChatMsg(msg)).join('')}
        </div>
        ${canSend ? `
        <div id="chat-input-area">
          <textarea id="chat-input" placeholder="اكتب رسالة..."></textarea>
          <input type="file" id="chat-file" style="width:120px;">
          <button onclick="sendChatMsg(${projectId})">إرسال</button>
        </div>` : ""}
        <button onclick="closeModal()">إغلاق</button>
      </div>
    `;
    document.getElementById("modals").innerHTML = modal;
    setTimeout(() => { let box = document.getElementById('chat-box'); if (box) box.scrollTop = box.scrollHeight; }, 100);
}
function renderChatMsg(msg) {
    let user = users.find(u => u.id === msg.userId);
    let role = user ? user.role : "unknown";
    let fileHtml = msg.fileName ? <div><a class="file-link" href="${msg.fileData}" download="${msg.fileName}">📎 ${msg.fileName}</a></div> : "";
    return `
      <div class="chat-msg ${role}">
        <div><b>${user ? user.name : "؟"}</b> (${role}):</div>
        <div>${msg.text}</div>
        ${fileHtml}
        <div class="chat-meta">${msg.date}</div>
      </div>
    `;
}
function sendChatMsg(projectId) {
    let text = document.getElementById("chat-input").value.trim();
    let fileInput = document.getElementById("chat-file");
    if (fileInput && fileInput.files.length > 0) {
        let file = fileInput.files[0];
        let reader = new FileReader();
        reader.onload = function (e) {
            _saveChatMsg(projectId, text, file.name, e.target.result);
        };
        reader.readAsDataURL(file);
    } else {
        _saveChatMsg(projectId, text, "", "");
    }
}
function _saveChatMsg(projectId, text, fileName, fileData) {
    if (!text && !fileData) return notify("اكتب رسالة أو أرفق ملف!", "error");
    let msg = {
        id: Date.now(),
        projectId,
        userId: currentUser.id,
        text,
        fileName,
        fileData,
        date: new Date().toLocaleString()
    };
    chats.push(msg);
    saveData("chats");
    showChat(projectId);
}

// حفظ واستيراد/تصدير البيانات
function saveData(entity) {
    if (entity === "users") localStorage.setItem("users", JSON.stringify(users));
    if (entity === "projects") localStorage.setItem("projects", JSON.stringify(projects));
    if (entity === "tasks") localStorage.setItem("tasks", JSON.stringify(tasks));
    if (entity === "comments") localStorage.setItem("comments", JSON.stringify(comments));
    if (entity === "chats") localStorage.setItem("chats", JSON.stringify(chats));
    if (entity === "files") localStorage.setItem("files", JSON.stringify(files));
    if (entity === "receipts") localStorage.setItem("receipts", JSON.stringify(receipts));
}
function exportAll() {
    let allData = { users, projects, tasks, comments, chats, files, receipts };
    const blob = new Blob([JSON.stringify(allData, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "system-data.json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify("تم تصدير البيانات!");
}
function importAll(event) {
    const file = event.target.files[0];
    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const json = JSON.parse(e.target.result);
            if (json.users) users = json.users;
            if (json.projects) projects = json.projects;
            if (json.tasks) tasks = json.tasks;
            if (json.comments) comments = json.comments;
            if (json.chats) chats = json.chats;
            if (json.files) files = json.files;
            if (json.receipts) receipts = json.receipts;
            saveData("users"); saveData("projects"); saveData("tasks"); saveData("comments"); saveData("chats"); saveData("files"); saveData("receipts");
            if (currentUser) renderDashboard();
            notify("تم استيراد البيانات بنجاح!");
        } catch {
            notify("ملف غير صالح!", "error");
        }
    };
    reader.readAsText(file);
}