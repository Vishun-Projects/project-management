var orgUsersObj, usersObj, flagsObj, gendersObj, maritalStatusObj, locationsObj, workTypesObj, levelsObj;
var departmentsObj, titlesObj, rmObj, formChanged=false, filterObj={}, fo={}, filterCondition="", chkList="#NA|True|False";

$().ready(function() {
	var html = $("<h1 class='cent'><b>Active Directory User Management</b></h1>\
				  <h2 class='cent'>Host: 192.168.0.10</h2>\
				  <div id='userList' class='user-list'></div>");
	html.appendTo("body");
	$.getJSON("ad.json", function(data) {
		AD = data;
		constantsLoaded = true;
		$(document).trigger("allLoaded");
	});
});
//
$(document).on("allLoaded", function() {
	getAll();
});
//
function getAll() {
	$.ajax({
		type: "POST",
		url: "ad.php",
		dataType: "json",
		async: true,
		data: {
			Action: AD.ACTIONS.GET_ALL
		},
		success: function(ret) {
			if (ret) {
				console.log("Get All Success:",ret);
				usersObj = ret.users;
				orgUsersObj = ret.users;
				flagsObj = ret.statics.filter(stat => stat.Type == AD.GLOBAL.FLAGS);
				gendersObj = ret.statics.filter(stat => stat.Type == AD.GLOBAL.GENDERS);
				maritalStatusObj = ret.statics.filter(stat => stat.Type == AD.GLOBAL.MARITAL_STATUS);
				locationsObj = ret.statics.filter(stat => stat.Type == AD.GLOBAL.OFFICES);
				workTypesObj = ret.statics.filter(stat => stat.Type == AD.GLOBAL.WORK_TYPES);
				levelsObj = ret.statics.filter(stat => stat.Type == AD.GLOBAL.LEVELS);
				departmentsObj = ret.statics.filter(stat => stat.Type == AD.GLOBAL.DEPARTMENTS);
				titlesObj = ret.statics.filter(stat => stat.Type == AD.GLOBAL.TITLES);
				rmObj = usersObj.filter(rm => rm.wpLevel >= 1);
				
				usersObj.sort((a, b) => {
					const dnA = a.displayName || "";
					const dnB = b.displayName || "";
					return dnA.localeCompare(dnB);
				});
				rmObj.sort(( a, b) => {
					const nA = a.cn.toUpperCase();
					const nB = b.cn.toUpperCase();
					if (nA < nB) {
						return -1;
					}
					if (nA > nB) {
						return 1;
					}
					return 0;
				});
				usersObj = structuredClone(orgUsersObj);
				updateUserList();
			}
		},
		error: function(ret) {
			console.log("Get All Error:", ret);
		}
	});
}
function updateUserList() {
	// $("#userList").remove();
	// let html = $("<div id='userList' class='user-list'></div>");
	// html.appendTo("body");
	//usersObj = structuredClone(orgUsersObj); // start here
	$("#userListTable").remove();
	let html = "";
	html += "<table id='userListTable' class='table table-striped table-bordered table-sm' cellspacing='0'>\
				<thead>\
					<tr>\
						<th>EmpID</th>\
						<th>Full Name</th>\
						<th>Location</th>\
						<th class='cent'>Type</th>\
						<th>Department</th>\
						<th>Title</th>\
						<th>Level</th>\
						<th>Email</th>\
						<th>Manager</th>\
						<th class='cent' title='Gender'><i class='fas fa-venus-mars'></i></th>\
						<th class='cent' title='Marital Status'><img src='images/ms.png' class='table-icon'></th>\
						<!-- <th class='cent'>Login Age</th> -->\
						<th class='cent' title='Reset Password'><img src='images/reset-password.png' class='table-icon'></th>\
						<th class='cent' title='Account Disabled'><img src='images/ad.png' class='table-icon'></th>\
						<th class='cent' title='Account Locked'><img src='images/al.png' class='table-icon'></th>\
						<th class='cent' title='Password Never Expires'><img src='images/pne.png' class='table-icon'></th>\
						<th class='cent' title='User Must Change Password On Next Logon'><img src='images/umcp.png' class='table-icon'></th>\
						<th class='cent' title='User Cannot Change Password'><img src='images/uccp.png' class='table-icon'></th>\
						<th class=cent' title='Delete User'><i class='fas fa-user-times'></i></th>\
					</tr>\
				<tbody>";

	let fDisabled = flagsObj.filter(flag => flag.Name == "ACCOUNT_DISABLED");
	let vDisabled = (fDisabled.length > 0) ? fDisabled[0].Value : 2;
	let fNoExpire = flagsObj.filter(flag => flag.Name == "DONT_EXPIRE_PASSWORD");
	let vNoExpire = (fNoExpire.length > 0) ? fNoExpire[0].Value : 65536;
	let fCantChange = flagsObj.filter(flag => flag.Name == "PASSWORD_CANT_CHANGE");
	let vCantChange = (fCantChange.length > 0) ? fCantChange[0].Value : 64;
	let fUmcp = flagsObj.filter(flag => flag.Name == "USER_MUST_CHANGE_PASSWORD");
	let vUmcp = (fUmcp.length > 0) ? fUmcp[0].Value : 0;

	$.each(usersObj, function(id, row) {
		let dn = row.distinguishedName;
		if (dn.substr(0,17) == "CN=Administrator," || dn.substr(0,9) == "CN=Guest," || dn.substr(0,10) == "CN=krbtgt," || row.description == "Admin") {
			return;
		}
		let loc = (row.physicalDeliveryOfficeName == 1) ? "MBP" : ((row.physicalDeliveryOfficeName == 2) ? "KBP" : "")
		let gender = (row.wpGender == 1) ? "M" : ((row.wpGender == 2) ? "F" : "");
		let marital = (row.wpMaritalStatus == 1) ? "S" : ((row.wpMaritalStatus == 2) ? "M" : "");
		let workType = (row.wpWorkType == 1) ? "WFO" : ((row.wpWorkType == 2) ? "WFH" : ((row.wpWorkType == 3) ? "HYB" : ""));
		let manager = (row.manager) ? row.manager.substring(3,row.manager.search(",")) : "";
		let acDisabled = ((row.userAccountControl & vDisabled) == vDisabled) ? " on" : "";
		let acLocked = (row.lockoutTime > 0) ? " on" : "";
		let acNoExpirePwd = ((row.userAccountControl & vNoExpire) == vNoExpire) ? " on" : "";
		let acPwdCantChange = ((row.userAccountControl & vCantChange) == vCantChange) ? " on" : "";
		let umcpChecked = (row.pwdLastSet && row.pwdLastSet == 0) ? " on" : "";
		let loginAge = "";
		if (row.lastLogon) {
			const msSince1601 = BigInt(row.lastLogon) / BigInt(10000);
			const epocDiff = BigInt(11644473600000);
			const ms = Number(msSince1601 - epocDiff);
			const lld = new Date(ms);
			const cd = new Date();
			loginAge = parseInt((cd-lld)/(1000*24*60*60));
		}
		let dept = "";
		if (row.department) {
			let d = departmentsObj.filter(dep => dep.Value == row.department);
			dept = (d.length > 0) ? d[0].Name : "Unknown";
		}
		let tit = "";
		if (row.title) {
			let t = titlesObj.filter(ti => ti.Value == row.title);
			tit = (t.length > 0) ? t[0].Name : "Unknown";
		}
		html +=	"<tr data-id='" + id + "' data-uac='" + row.userAccountControl + "'>\
					<td>" + (row.employeeID || "") + "</td>\
					<td class='display-name'>" + (row.displayName || "") + "</td>\
					<td>" + (loc) + "</td>\
					<td class='cent'>" + (workType|| "") + "</td>\
					<td>" + dept + "</td>\
					<td>" + tit + "</td>\
					<td class='cent'>" + (row.wpLevel || "") + "</td>\
					<td>" + (row.mail || "") + "</td>\
					<td>" + (manager || "") + "</td>\
					<td class='cent'>" + (gender || "") + "</td>\
					<td class='cent'>" + (marital || "") + "</td>\
					<td class='cent reset-password'><i class='fas fa-check' title='Reset Password'></i></td>\
					<!-- <td class='cent'>" + (loginAge || "") + "</td> -->\
					<td class='cent' title='Account Disabled'><div data-iam='ad' class='circle" + acDisabled + "'></div></td>\
					<td class='cent' title='Account Locked'><div data-iam='al' class='circle" + acLocked + "'></div></td>\
					<td class='cent' title='Password Never Expires'><div data-iam='pne' class='circle" + acNoExpirePwd + "'></div></td>\
					<td class='cent' title='User Must Change Password'><div data-iam='umcp' class='circle" + umcpChecked + "'></div></td>\
					<td class='cent'><div data-iam='uccp' class='circle" + acPwdCantChange + "'></div></td>\
					<td class='cent delete-user'><i class='fas fa-times'></i></td>\
				</tr>"
					
	});
	html += "</tbody>\
			</table>";
	$("#userList").empty();
	$(html).appendTo("#userList");
	$("#userListTable").DataTable({
		"ordering": false	
	});
	$("#userListTable_filter").empty().append("<i class='fas fa-user-plus' id='addNew' title='Add new user'></i>&nbsp;&nbsp;&nbsp;<i id='userTableFilterButton' class='fas fa-filter' title='Filter user list'></i>");
	//
	updateFilterButtonStatus();
	//
	$("body").off("click", "#userTableFilterButton");
	$("body").on("click", "#userTableFilterButton", function() {
		showFilter();
	});
	$("body").off("click", "div.circle");
	$("body").on("click", "div.circle", function() {
		// $(this).toggleClass("on");
		let isOn = ($(this).hasClass("on") ? "true" : "false");
		let id = $(this).parent().parent().data("id");
		let uac = $(this).parent().parent().attr("data-uac");
		let iam = $(this).data("iam");
		let val = "";
		switch (iam) {
			case "ad":
				val = flagsObj.filter(flag => flag.Name == "ACCOUNT_DISABLED")[0].Value;
				break;
			case "al":
				val = flagsObj.filter(flag => flag.Name == "ACCOUNT_LOCKED")[0].Value;
				if (isOn == "false") {
					showMessage({
						modal: false,
						type: AD.INFO.ERROR,
						message: "Only <b>locked</b> accounts can be <b>unlocked</b>. To prevent login by user, consider disabling the account.",
						autoHideTimeout: 5000
					});
					return;
				}
				break;
			case "pne":
				val = flagsObj.filter(flag => flag.Name == "DONT_EXPIRE_PASSWORD")[0].Value;
				break;
			case "uccp":
				val = flagsObj.filter(flag => flag.Name == "PASSWORD_CANT_CHANGE")[0].Value;
				break;
			case "umcp":
				val = flagsObj.filter(flag => flag.Name == "USER_MUST_CHANGE_PASSWORD")[0].Value;
				break;
		}
		editFlag({
			id: id,
			who: iam,
			value: val,
			on: isOn,
			uac: uac
		}, this);
	});
	//
	$("body").off("click", ".display-name");
	$("body").on("click", ".display-name", function() {
		let rowID = $(this).parent().data("id");
		editUser(rowID, AD.ACTIONS.EDIT_USER);
	});
	$("body").off("click", ".delete-user");
	$("body").on("click", ".delete-user", function() {
		let rowID = $(this).parent().data("id");
		deleteUser(rowID);
	});
	$("body").off("click", ".reset-password");
	$("body").on("click", ".reset-password", function() {
		let rowID = $(this).parent().data("id");
		resetPassword(rowID);
	});
	$("#addNew").off("click").on("click", function() {
		editUser("0", AD.ACTIONS.ADD_USER);
	});
	//$(".dataTables_length").hide();
}
//
function editUser(uid, action) {
	formChanged = false;
	
	uo = usersObj[uid];
	//
	$(".user-cover").add(".user-base").remove();
	// let html = "";
	let html = `<div class='user-cover'>
					<div class='user-base'>
						<i class='far fa-times-circle fa-lg user-base-close'></i>
						<div class='row'>
							<div class='col-md-4'>
								<div class='md-form'>
									<i class='fas fa-align-left prefix'></i>
									<input type='text' id='iFirstName' class='form-control'>
									<label for='iFirstName' class='mandatory'>First Name</label>
								</div>
							</div>
							<div class='col-md-4'>
								<div class='md-form'>
									<i class='fas fa-align-center prefix'></i>
									<input type='text' id='iMiddleName' class='form-control'>
									<label for='iMiddleName'>Middle Name</label>
								</div>
							</div>
							<div class='col-md-4'>
								<div class='md-form'>
									<i class='fas fa-align-right prefix'></i>
									<input type='text' id='iLastName' class='form-control'>
									<label for='iLastName' class='mandatory'>Last Name</label>
								</div>
							</div>
						</div>
						<div class='row'>
							<div class='col-md-4'>
								<div class='md-form'>
									<i class='fas fa-calendar-alt prefix'></i>
									<input type='text' id='iBirthDate' class='form-control'>
									<label for='iBirthDate' class='mandatory'>Birth Date</label>
								</div>
							</div>
							<div class='col-md-4'>
								<div class='md-form type-select' data-src='iGender' data-field='Gender'>
									<i class='fas fa-venus-mars prefix'></i>
									<select id='iGender' class='mdb-select with-prefix md-form'></select>
								</div>
							</div>
							<div class='col-md-4'>
								<div class='md-form type-select' data-src='iMaritalStatus' data-field='Marital Status'>
									<i class='fas fa-ring prefix'></i>
									<select id='iMaritalStatus' class='mdb-select with-prefix md-form'></select>
								</div>
							</div>
						</div>
						<div class='row'>
							<div class='col-md-4'>
								<div class='md-form'>
									<i class='fas fa-mobile-alt prefix'></i>
									<input type='number' id='iMobile' class='form-control' maxlength=10>
									<label for='iMobile' class='mandatory'>Mobile</label>
								</div>
							</div>
							<div class='col-md-4'>
								<div class='md-form'>
									<i class='fas fa-at prefix'></i>
									<input type='text' id='iPersonalEmail' class='form-control'>
									<label for='iPersonalEmail' class='mandatory'>Personal Email ID</label>
								</div>
							</div>
						</div>
						<hr id='hr1'>
						<div class='row'>
							<div class='col-md-6'>
								<div class='md-form'>
									<i class='fas fa-signature prefix'></i>
									<input type='text' id='iDisplayName' class='form-control disabled'>
									<label for='iDisplayName' class='mandatory'>Display Name</label>
								</div>
							</div>
							<div class='col-md-6'>
								<div class='md-form'>
									<i class='fas fa-at prefix'></i>
									<input type='text' id='iOfficialEmail' class='form-control disabled'>
									<label for='iOfficialEmail' class='mandatory'>Official Email ID</label>
								</div>
							</div>
						</div>
						<div class='row'>
							<div class='col-md-4'>
								<div class='md-form'>
									<i class='fas fa-user prefix'></i>
									<input type='text' id='iUserName' class='form-control disabled'>
									<label for='iUserName' class='mandatory'>Username</label>
								</div>
							</div>
							<div class='col-md-4'>
								<div class='md-form'>
									<i class='fas fa-fingerprint prefix'></i>
									<input type='text' id='iEmployeeID' class='form-control'>
									<label for='iEmployeeID' class='mandatory'>Employee ID</label>
								</div>
							</div>
							<div class='col-md-4'>
								<div class='md-form'>
									<i class='fas fa-calendar-alt prefix'></i>
									<input type='text' id='iJoinDate' class='form-control'>
									<label for='iJoinDate' class='mandatory'>Joining Date</label>
								</div>
							</div>
						</div>
						<div class='row pwd'>
							<div class='col-md-4'>
								<div class='md-form'>
									<i class='fas fa-lock prefix'></i>
									<input type='password' id='iPassword' class='form-control'>
									<label for='iPassword' class='mandatory'>Password</label>
									<span id='iPasswordEye' class='fa fa-eye-slash suffix'></span>
								</div>
							</div>
							<div class='col-md-4'>
								<div class='md-form'>
									<i class='fas fa-lock prefix'></i>
									<input type='password' id='cPassword' class='form-control'>
									<label for='cPassword' class='mandatory'>Confirm Password</label>
									<span id='cPasswordEye' class='fa fa-eye-slash suffix'></span>
								</div>
							</div>
						</div>
						<div class='row'>
							<div class='col-md-4'>
								<div class='md-form type-select' data-src='iLocation' data-field='Location'>
									<i class='fas fa-map-marker prefix'></i>
									<select style='width:10px;' id='iLocation' class='mdb-select with-prefix md-form'></select>
								</div>
							</div>
							<div class='col-md-4'>
								<div class='md-form type-select' data-src='iWorkType' data-field='Work Type'>
									<i class='far fa-building prefix'></i>
									<select style='width:10px;' id='iWorkType' class='mdb-select with-prefix md-form'></select>
								</div>
							</div>
							<div class='col-md-4'>
								<div class='md-form type-select' data-src='iLevel' data-field='Level'>
									<i class='fas fa-sitemap prefix'></i>
									<select style='width:10px;' id='iLevel' class='mdb-select with-prefix md-form'></select>
								</div>
							</div>
						</div>
						<div class='row'>
							<div class='col-md-4 dropup'>
								<div class='md-form type-select' style='width: 90%' data-src='iDepartment' data-field='Department'>
									<img src='images/dep.png' class='dep prefix'>
									<select style='width:10px;' id='iDepartment' class='mdb-select with-prefix md-form' searchable='Search here...' data-container='body'></select>
								</div>
							</div>
							<div class='col-md-4 dropup'>
								<div class='md-form type-select' style='width: 90%' data-src='iTitle' data-field='Title'>
									<img src='images/desig.png' class='desig prefix'>
									<select style='width:10px;' id='iTitle' class='mdb-select with-prefix md-form' searchable='Search here...' data-container='body'></select>
								</div>
							</div>
							<div class='col-md-4 dropup'>
								<div class='md-form type-select' style='width: 90%' data-src='iRM' data-field='ReportingManager'>
									<img src='images/rm.png' class='rm prefix'>
									<select style='width:10px;' id='iRM' class='mdb-select with-prefix md-form' searchable='Search here...' data-container='body'></select>
								</div>
							</div>
						</div>
						<div class='row'>
							<div class='col-md-6 cent'>
								<button type='button' id='btnSave' class='btn btn-primary'>Save</button>
							</div>
							<div class='col-md-6 cent'>
								<button type='button' id='btnCancel' class='btn btn-default'>Cancel</button>
							</div>
						</div>
					</div>
				</div>`;
	$(html).appendTo("body");
	//
	//
	//
	let op = "";
	let ig = $("#iGender");
	ig.append("<option value='0' disabled selected>Gender...</option>");
	Object.keys(gendersObj).forEach(function(idx) {
		op = gendersObj[idx];
		ig.append("<option value='"+op.Value+"'>"+op.Name+"</option>");
	});
	let ims = $("#iMaritalStatus");
	ims.append("<option value='0' disabled selected>Marital Status...</option>");
	Object.keys(maritalStatusObj).forEach(function(idx) {
		op = maritalStatusObj[idx];
		ims.append("<option value='"+op.Value+"'>"+op.Name+"</option>");
	});
	let iloc = $("#iLocation");
	iloc.append("<option value='0' disabled selected>Location...</option>");
	Object.keys(locationsObj).forEach(function(idx) {
		op = locationsObj[idx];
		iloc.append("<option value='"+op.Value+"'>"+op.Name+"</option>");
	});
	let iwt = $("#iWorkType");
	iwt.append("<option value='0' disabled selected>Type...</option>");
	Object.keys(workTypesObj).forEach(function(idx) {
		op = workTypesObj[idx]
		iwt.append("<option value='"+op.Value+"'>"+op.Name+"</option>");
	});
	let ilev = $("#iLevel");
	ilev.append("<option value='0' disabled selected>Level...</option>");
	Object.keys(levelsObj).forEach(function(idx) {
		op = levelsObj[idx];
		ilev.append("<option value='"+op.Value+"'>"+op.Name+"</option>");
	});
	let idep = $("#iDepartment");
	idep.append("<option value='0' disabled selected>Department...</option>");
	Object.keys(departmentsObj).forEach(function(idx) {
		op = departmentsObj[idx];
		idep.append("<option value='"+op.Value+"'>"+op.Name+"</option>");
	});
	let it = $("#iTitle");
	it.append("<option value='0' disabled selected>Title...</option>");
	Object.keys(titlesObj).forEach(function(idx) {
		op = titlesObj[idx];
		it.append("<option value='"+op.Value+"'>"+op.Name+"</option>");
	});
	let ir = $("#iRM");
	ir.append("<option value='0' disabled selected>Reporting Manager...</option>");
	Object.keys(rmObj).forEach(function(idx) {
		op = rmObj[idx];
		(op.cn) ? ir.append("<option value='"+op.cn+"'>"+op.cn+"</option>") : "";
	});
	//
	$(".user-cover").show();
	if (action == AD.ACTIONS.EDIT_USER) {
		$(".row.pwd").hide();
		$("#iFirstName").val(uo.givenName).trigger("change");
		$("#iMiddleName").val(uo.middleName).trigger("change");
		$("#iLastName").val(uo.sn).trigger("change");
		let bd = (uo.wpBirthDate) ? uo.wpBirthDate.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\.0Z$/) : "";
		if (bd) {
			const [, year, month, day, hour, minute, second] = bd;
			bd = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}Z`);
			$("#iBirthDate").val(formatDate(bd)).trigger("change");
		}
		$("#iGender").val(uo.wpGender).parent().find("i").addClass("active");
		$("#iMaritalStatus").val(uo.wpMaritalStatus).parent().find("i").addClass("active");
		$("#iMobile").val(uo.mobile).trigger("change");
		$("#iPersonalEmail").val(uo.wpPersonalEmail).trigger("change");
		$("#iDisplayName").val(uo.displayName).trigger("change");
		(uo.mail) ? $("#iOfficialEmail").val(uo.mail).trigger("change") : $("#iOfficialEmail").val(uo.sAMAccountName.toLowerCase() + AD.GLOBAL.EMAIL_DOMAIN).trigger("change");
		$("#iUserName").val(uo.sAMAccountName.toLowerCase()).trigger("change");
		$("#iEmployeeID").val(uo.employeeID).trigger("change");
		let jd = (uo.wpJoinDate) ? uo.wpJoinDate.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})\.0Z$/) : "";
		if (jd) {
			const [, year, month, day, hour, minute, second] = jd;
			jd = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}Z`);
			$("#iJoinDate").val(formatDate(jd)).trigger("change");
		}
		$("#iLocation").val(uo.physicalDeliveryOfficeName).parent().find("i").addClass("active");
		$("#iWorkType").val(uo.wpWorkType).parent().find("i").addClass("active");
		$("#iLevel").val(uo.wpLevel).parent().find("i").addClass("active");
		(uo.department) ? $("#iDepartment").val(uo.department).parent().find("img").addClass("active") : "";
		(uo.title) ? $("#iTitle").val(uo.title).parent().find("img").addClass("active") : "";
		let rm = (uo.manager) ? uo.manager.substring(3,uo.manager.indexOf(",")) : "";
		(uo.manager) ? $("#iRM").val(rm).parent().find("img").addClass("active") : "";
		$("#iMobile").off("input").on("input", function() {
			if (this.value.length > this.maxLength) {
				this.value = this.value.slice(0, this.maxLength);
			}
		});
	}
	$("#iJoinDate").add("#iBirthDate").datepicker({
		dateFormat: "dd-M-yy",
		constrainInput: true,
		changeYear: true,
		yearRange: "-60:+0",
		minDate: "-78y",
		maxDate: new Date()
	});
	$("#iMobile").off("input").on("input", function() {
		if (this.value.length > this.maxLength) {
			this.value = this.value.slice(0, this.maxLength);
		}
	});
	//
	$("#iFirstName")
	.add("#iMiddleName")
	.add("#iLastName")
	.add("#iBirthDate")
	.add("#iGender")
	.add("#iMaritalStatus")
	.add("#iMobile")
	.add("#iPersonalEmail")
	.add("#iDisplayName")
	.add("#iOfficialEmail")
	.add("#iUserName")
	.add("#iPassword")
	.add("#cPassword")
	.add("#iEmployeeID")
	.add("#iJoinDate")
	.add("#iLocation")
	.add("#iWorkType")
	.add("#iLevel")
	.add("#iDepartment")
	.add("#iTitle")
	.add("#iRM")
	.on("change", function() {
		formChanged = true;
	});
	$("#iFirstName").add("#iMiddleName").add("#iLastName").on("input change blur", function() {
		let fn = $("#iFirstName").val().trim();
		let mn = $("#iMiddleName").val().trim();
		let ln = $("#iLastName").val().trim();
		$("#iFirstName").val(fn.charAt(0).toUpperCase() + fn.slice(1).toLowerCase());
		$("#iMiddleName").val(mn.charAt(0).toUpperCase() + mn.slice(1).toLowerCase());
		$("#iLastName").val(ln.charAt(0).toUpperCase() + ln.slice(1).toLowerCase());
		//let found = usersObj.filter(user => user.cn == dn);
		if (/*found.length == 1 &&*/ action == AD.ACTIONS.ADD_USER) {
			let dn = fn+" "+ln;
			let oe = $("#iOfficialEmail").val();
			$("#iDisplayName").val(dn).trigger("change");
			$("#iOfficialEmail").val(fn.toLowerCase() + "." + ln.toLowerCase() + AD.GLOBAL.EMAIL_DOMAIN).trigger("change");
			$("#iUserName").val(oe.replace(AD.GLOBAL.EMAIL_DOMAIN, "")).trigger("change");
		} else {
			// dn = fn + (" " + mn.substr(0,1) + " " + ln).replaceAll("  ", " ");
			// found = usersObj.filter(user => user.cn == dn);
			// if (found.length > 0) {
				// setError($("#iMiddleName"), "Please enter the middle name as there is already a user by this name");
				// $("#iDisplayName").val("").trigger("change");
				// $("#iOfficialEmail").add("#iUserName").val("").trigger("change");
			// } else {
				// clearError($("#iMiddleName"));
				// $("#iDisplayName").val(dn).trigger("change");
				// if (action == AD.ACTIONS.ADD_USER) {
					// let oe = (fn.toLowerCase() + "." + mn.substr(0,1).toLowerCase() + "." + ln.toLowerCase() + AD.GLOBAL.EMAIL_DOMAIN).replaceAll("..", ".").replaceAll(".@", "@");
					// $("#iOfficialEmail").val(oe).trigger("change");
					// $("#iUserName").val(oe.replace("@wpsgp.com", "")).trigger("change");
				// }
			// }
		}
	});
	$("#iType").add("#iGender").add("#iMaritalStatus").add("#iLevel").add("#iWorkType").add("#iLocation").add("#iDepartment").add("#iTitle").add("#iRM").materialSelect();
	$("#iEmployeeID").on("blur", function() {
		let empId = $(this).val().trim().toUpperCase();
		$(this).val(empId);
		let ret = usersObj.filter(user => user.employeeID == empId);
		if (ret.length > 0) {
			showMessage({
				modal: true,
				type: AD.INFO.ERROR,
				message: "Employee ID <b>"+empId+"</b> already exists.",
				/*autoHideTimeout: 5000,*/
				callback: function() {
					hideMessage();
				}
			});
		}
	});
	//
	//
	//
	$(".user-base-close").add("#btnCancel").off("click").on("click", function() {
		if (formChanged) {
			showModal({
				title: "Attention!",
				message: "Changes have been made. Are you sure you want to exit without saving?",
				buttons: [
					{
						label: "Yes",
						type: AD.BUTTON_TYPES.PRIMARY,
						callback: function() {
							$("#myModal").add(".modal-backdrop").remove();
							$(".user-cover").remove();
						}
					},
					{
						label: "No",
						type: AD.BUTTON_TYPES.SECONDARY,
						callback: function() {
							$("#myModal").add(".modal-backdrop").remove();
						}
					}
				]
			});
		} else {
			$(".user-cover").remove();
		}
	});
	$("#btnSave").off("click").on("click", function() {
		//showMessage({
		//});
		
		if (validateForm(action)) {
			return;
		}
		let bd = new Date($("#iBirthDate").val());
		//bd = bd.getFullYear() + "" + (bd.getMonth()+1) + ((bd.getDate() < 10) ? "0"+bd.getDate() : bd.getDate()) + "000000.0Z";
		bd = bd.getFullYear() + "" + (((bd.getMonth()+1) < 10) ? "0"+(bd.getMonth()+1) : (bd.getMonth()+1)) + ((bd.getDate() < 10) ? "0"+bd.getDate() : bd.getDate()) + "000000.0Z";
		let jd = new Date($("#iJoinDate").val());
		jd = jd.getFullYear() + "" + (((jd.getMonth()+1) < 10) ? "0"+(jd.getMonth()+1) : (jd.getMonth()+1)) + ((jd.getDate() < 10) ? "0"+jd.getDate() : jd.getDate()) + "000000.0Z";

		$.ajax({
			type: "POST",
			url: "ad.php",
			dataType: "json",
			async: true,
			data: {
				Action: action,
				FirstName: $("#iFirstName").val(),
				MiddleName: $("#iMiddleName").val(),
				LastName: $("#iLastName").val(),
				BirthDate: bd,
				Gender: $("#iGender").val(),
				MaritalStatus: $("#iMaritalStatus").val(),
				Mobile: $("#iMobile").val(),
				PersonalEmail: $("#iPersonalEmail").val(),
				DisplayName: $("#iDisplayName").val(),
				OfficialEmail: $("#iOfficialEmail").val(),
				UserName: $("#iUserName").val(),
				Password: $("#iPassword").val(),
				EmployeeID: $("#iEmployeeID").val(),
				JoinDate: jd,
				Location: $("#iLocation").val(),
				WorkType: $("#iWorkType").val(),
				Level: $("#iLevel").val(),
				Department: $("#iDepartment").val(),
				Title: $("#iTitle").val(),
				RM: "CN=" + $("#iRM").val() + ",CN=Users," + AD.GLOBAL.LOCAL_DOMAIN.substring(1).split('.').map(part => 'DC=' + part.toUpperCase()).join(','),
				UAC: parseInt(flagsObj.filter(flag => flag.Name=="NORMAL_ACCOUNT")[0].Value) + parseInt(flagsObj.filter(flag => flag.Name=="ACCOUNT_DISABLED")[0].Value)
			},
			success: function(ret) {
				console.log("Add User Success:", ret);
				if (ret.code == 0) {
					$(".user-cover").remove();
					getAll();
					showMessage({
						type: AD.INFO.SUCCESS,
						message: ret.message,
						autoHideTimeout: 5000
					});
					
				}
			},
			error: function(ret) {
				console.log("Add User Error:", ret);
			}
		});
	});
	//
	//
	//
	$("span.suffix").off("click").on("click", function() {
		$(this).toggleClass("on");
		if($(this).hasClass("on")) {
			$(this).removeClass("fa-eye-slash").addClass("fa-eye");
			$(this).parent().find("input").attr("type", "text");
		} else {
			$(this).removeClass("fa-eye").addClass("fa-eye-slash");
			$(this).parent().find("input").attr("type", "password");
		}
	});
	//
	$("input.search.form-control.w-100").off("keypress").on("keypress", function(key) {
		if (key.keyCode == 13) {
			let src = $(this).parent().parent().parent().parent().parent().data("src");
			let fld = $(this).parent().parent().parent().parent().parent().data("field");
			if (src == "iDepartment" || src == "iTitle" || src == "iLocation") {
				let val = $(this).val();
				showModal({
					title: "Add option...",
					message: "Are you sure you want to add '"+val+"' to "+fld+"?",
					buttons: [
						{
							label: "Yes",
							type: AD.BUTTON_TYPES.PRIMARY,
							callback: function() {
								$.ajax({
									type: "POST",
									url: "ad.php",
									dataType: "json",
									async: true,
									data: {
										Action: AD.ACTIONS.ADD_DROPDOWN,
										type: fld,
										value: val
									},
									success: function(ret) {
										console.log("Add Option Success:",ret);
										if (ret) {
											
										}
									},
									error: function(ret) {
										console.log("Add Option Error:", ret);
									}
								});
							}
						},
						{
							label: "No",
							type: AD.BUTTON_TYPES.SECONDARY,
							callback: function() {
							}
						}
					]
				});
			}
		}
	});
}
//
function deleteUser(uid) {
	uo = usersObj[uid];
	showModal({
		title: "Delete User",
		message: "Are you sure you want to delete user <b>"+uo.displayName+"</b>?",
		buttons: [
			{
				label: "Yes",
				type: AD.BUTTON_TYPES.PRIMARY,
				callback: function() {
					$.ajax({
						type: "POST",
						url: "ad.php",
						dataType: "json",
						async: true,
						data: {
							Action: AD.ACTIONS.DELETE_USER,
							DisplayName: uo.displayName
						},
						success: function(ret) {
							console.log("Delete User Success:", ret);
							if (ret && ret.code == 0) {
								getAll();
								showMessage({
									type: AD.INFO.SUCCESS,
									message: ret.message,
									autoHideTimeout: 5000,
									callback: function() {
										hideMessage();
									}
								});
							}
						},
						error: function(ret) {
							console.log("Delete User Error:", ret);
							showMessage({
								type: AD.INFO.ERROR,
								message: ret.message,
								autoHideTimeout: 5000,
								callback: function() {
									hideMessage();
								}
							});
						}
					});
				}
			},
			{
				label: "No",
				type: AD.BUTTON_TYPES.SECONDARY,
				callback: function() {
					$("#myModal").add(".modal-backdrop").remove();
				}
			}
		]
	});
}
//
function resetPassword(uid) {
	uo = usersObj[uid];
	let html = "";
	html += "<div class='cover'>\
				<div class='reset-base'>\
					<div class='reset-title cent'>Reset Password for user: <b>" + uo.cn + "</b></div>\
					<div class='row'>\
						<div class='col-md-12'>\
							<div class='md-form'>\
								<i class='fas fa-lock prefix'></i>\
								<input type='password' id='rPassword' class='form-control'>\
								<label for='rPassword' class='mandatory'>New Password</label>\
								<span id='rPasswordEye' class='fa fa-eye-slash suffix'></span>\
							</div>\
						</div>\
					</div>\
					<div class='row'>\
						<div class='col-md-12'>\
							<div class='md-form'>\
								<i class='fas fa-lock prefix'></i>\
								<input type='password' id='rcPassword' class='form-control'>\
								<label for='rcPassword' class='mandatory'>Confirm Password</label>\
								<span id='rcPasswordEye' class='fa fa-eye-slash suffix'></span>\
							</div>\
						</div>\
					</div>\
					<div class='row'>\
						<div class='col-md-6 cent'>\
							<button type='button' id='rSave' class='btn btn-primary'>Save</button>\
						</div>\
						<div class='col-md-6 cent'>\
							<button type='button' id='rCancel' class='btn btn-default'>Cancel</button>\
						</div>\
					</div>\
				</div>\
			</div>"
	$(html).appendTo("body");
	$(".cover").show();
	//
	$("span.suffix").off("click").on("click", function() {
		$(this).toggleClass("on");
		if($(this).hasClass("on")) {
			$(this).removeClass("fa-eye-slash").addClass("fa-eye");
			$(this).parent().find("input").attr("type", "text");
		} else {
			$(this).removeClass("fa-eye").addClass("fa-eye-slash");
			$(this).parent().find("input").attr("type", "password");
		}
	});
	//
	$("body").off("click", "#rCancel");
	$("body").on("click", "#rCancel", function() {
		$(".cover").remove();
	});
	$("body").off("click", "#rSave");
	$("body").on("click", "#rSave", function() {
		let rp = $("#rPassword");
		let rcp = $("#rcPassword");
		let err = false;
		if (!validatePassword(rp)) {
			setError(rp, "Invalid password!");
			err = true;
		} else {
			clearError(rp);
			if (rp.val() != rcp.val()) {
				setError(rcp, "Passwords do not match");
				err = true;
			} else {
				clearError(rcp);
			}
		}
		if (!err) {
			$.ajax({
				type: "POST",
				url: "ad.php",
				dataType: "json",
				async: true,
				data: {
					Action: AD.ACTIONS.RESET_PASSWORD,
					DisplayName: uo.displayName,
					Password: rp.val(),
					OrgUAC: uo.userAccountControl,
					NormalAccount: flagsObj.filter(flag => flag.Name == "NORMAL_ACCOUNT")[0].Value
				},
				success: function(ret) {
					console.log("Reset Password Success:", ret);
					if (ret && ret.code == 0) {
						showMessage({
							type: AD.INFO.SUCCESS,
							message: ret.message,
							autoHideTimeout: 5000,
							callback: function() {
								hideMessage();
							}
						});
					}
				},
				error: function(ret) {
					console.log("Reset Password Error:", ret);
					showMessage({
						type: AD.INFO.ERROR,
						message: ret.message,
						autoHideTimeout: 5000,
						callback: function() {
							hideMessage();
						}
					});
				}
			});
		}
	});
	//
}
//
function editFlag(obj, me) {
		// editFlag({
			// id: id,
			// who: iam,
			// value: val,
			// on: isOn,
			// uac: uac
		// });
	showMessage({
		type: AD.INFO.WARNING,
		message: "Attempting to update settings...",
		autoHideTimeout: 5000,
		callback: function() {
			hideMessage();
		}
	});
	let dn = usersObj[obj.id].cn;
	
	$.ajax({
		type: "POST",
		url: "ad.php",
		dataType: "json",
		async: true,
		data: {
			Action: AD.ACTIONS.EDIT_FLAG,
			DN: dn,
			Who: obj.who,
			Value: obj.value,
			On: obj.on,
			UAC: obj.uac
		},
		success: function(ret) {
			console.log("Edit Flag Success:", ret);
			if (ret && ret.code == 0) {
				$(me).parent().parent().attr("data-uac", ret.UAC);
				//getAll();
				if (obj.on=="true") {
					$(me).removeClass("on");
				} else {
					$(me).addClass("on");
				}
				showMessage({
					type: AD.INFO.SUCCESS,
					message: ret.message,
					autoHideTimeout: 5000,
					callback: function() {
						hideMessage();
					}
				});
			}
		},
		error: function(ret) {
			console.log("Edit Flag Error:", ret);
			showMessage({
				type: AD.INFO.ERROR,
				message: ret.message,
				autoHideTimeout: 5000,
				callback: function() {
					hideMessage();
				}
			});
		}
	});
}
//
function showFilter() {
	let fo = filterObj;
	
	let genList = "#NA|";
	Object.keys(gendersObj).forEach(function(idx) {
		op = gendersObj[idx];
		genList += op.Name+"|";
	});
	genList = genList.slice(0, -1);
	
	let msList = "#NA|";
	Object.keys(maritalStatusObj).forEach(function(idx) {
		op = maritalStatusObj[idx];
		msList += op.Name+"|";
	});
	msList = msList.slice(0, -1);
	
	let locList = "#NA|";
	Object.keys(locationsObj).forEach(function(idx) {
		op = locationsObj[idx];
		locList += op.Name+"|";
	});
	locList = locList.slice(0, -1);
	
	let wtList = "#NA|";
	Object.keys(workTypesObj).forEach(function(idx) {
		op = workTypesObj[idx];
		wtList += op.Name+"|";
	});
	wtList = wtList.slice(0, -1);
	
	let levList = "#NA|";
	Object.keys(levelsObj).forEach(function(idx) {
		op = levelsObj[idx];
		levList += op.Name+"|";
	});
	levList = levList.slice(0, -1);
	//
	let html = "";
	html += "<div class='filter-cover'>\
				<div class='filter-base'>\
					<div class='row pad20'>\
						<div class='col-md-4'>\
							<label>First Name contains:\
								<input type='text' id='fFirstName' class='filter-input w50' placeholder='Enter text...'>\
							</label>\
						</div>\
						<div class='col-md-4'>\
							<label>Middle Name contains:\
								<input type='text' id='fMiddleName' class='filter-input w50' placeholder='Enter text...'>\
							</label>\
						</div>\
						<div class='col-md-4'>\
							<label>Last Name contains:\
								<input type='text' id='fLastName' class='filter-input w50' placeholder='Enter text...'>\
							</label>\
						</div>\
					</div>\
					<div class='row pad20'>\
						<div class='col-md-4'>\
							<label>Birth Date\
								<span id='ssBirthDate' class='span-spin' data-input='fBirthDate' data-idx=0 data-colon=0 data-options='#NA|=|<|>'></span>\
							</label>\
							<input type='text' id='fBirthDate' class='filter-input w50' placeholder='Enter/select date...'>\
						</div>\
						<div class='col-md-4'>\
							<label>Gender equal to: <span id='ssGender' class='span-spin' data-colon=0 data-idx=0 data-options="+genList+"></span></label>\
						</div>\
						<div class='col-md-4'>\
							<label>Marital Status equal to: <span id='ssMaritalStatus' class='span-spin' data-colon=0 data-idx=0 data-options="+msList+"></span></label>\
						</div>\
					</div>\
					<div class='row pad20'>\
						<div class='col-md-4'>\
							<label>Mobile contains:\
								<input type='number' id='fMobile' class='filter-input w50' maxlength=10 placeholder='Enter number...'>\
							</label>\
						</div>\
						<div class='col-md-4'>\
							<label>Personal Email contains:\
								<input type='text' id='fPersonalEmail' class='filter-input w50' placeholder='Enter text...'>\
							</label>\
						</div>\
						<div class='col-md-4'>\
							<label>Official Email contains:\
								<input type='text' id='fOfficialEmail' class='filter-input w50' placeholder='Enter text...'>\
							</label>\
						</div>\
					</div>\
					<div class='row pad20'>\
						<div class='col-md-4'>\
							<label>Username contains:\
								<input type='text' id='fUserName' class='filter-input w50' placeholder='Enter text...'>\
							</label>\
						</div>\
						<div class='col-md-4'>\
							<label>Employee ID contains:\
								<input type='text' id='fEmployeeID' class='filter-input w50' placeholder='Enter text...'>\
							</label>\
						</div>\
						<div class='col-md-4'>\
							<label>Joining Date\
								<span id='ssJoinDate' class='span-spin' data-idx=0 data-input='fJoinDate' data-colon=0 data-options='#NA|=|<|>'></span>\
							</label>\
							<input type='text' id='fJoinDate' class='filter-input w50' placeholder='Enter/select date...'>\
						</div>\
					</div>\
					<div class='row pad20'>\
						<div class='col-md-4'>\
							<label>Location equal to: <span id='ssLocation' class='span-spin' data-colon=0 data-idx=0 data-options="+locList+"></span></label>\
						</div>\
						<div class='col-md-4'>\
							<label>Work Type equal to: <span id='ssWorkType' class='span-spin' data-colon=0 data-idx=0 data-options="+wtList+"></span></label>\
						</div>\
						<div class='col-md-4'>\
							<label>Level equal to: <span id='ssLevel' class='span-spin' data-colon=0 data-idx=0 data-options="+levList+"></span></label>\
						</div>\
					</div>\
					<div class='row pad20'>\
						<div class='col-md-4 dropup'>\
							<label>Department equal to:\
								<select id='fDepartment' class='filter-select'></select>\
							</label>\
						</div>\
						<div class='col-md-4 dropup'>\
							<label>Title equal to:\
								<select id='fTitle' class='filter-select'></select>\
							</label>\
						</div>\
						<div class='col-md-4 dropup'>\
							<label>Reporting Manager equal to:\
								<select id='fRM' class='filter-select'></select>\
							</label>\
						</div>\
					</div>\
					<div class='row'>\
						<div class='col-md-3'>\
							<label>Account Disabled: <span id='ssAD' class='span-spin' data-colon=0 data-idx=0 data-options="+chkList+"></span></label>\
						</div>\
						<div class='col-md-3'>\
							<label>Account Locked: <span id='ssAL' class='span-spin' data-colon=0 data-idx=0 data-options="+chkList+"></span></label>\
						</div>\
						<div class='col-md-3'>\
							<label>Password Never Expires: <span id='ssPNE' class='span-spin' data-colon=0 data-idx=0 data-options="+chkList+"></span></label>\
						</div>\
						<div class='col-md-3'>\
							<label>User Must Change Password: <span id='ssUMCP' class='span-spin' data-colon=0 data-idx=0 data-options="+chkList+"></span></label>\
						</div>\
					</div>\
					<div class='row'>\
						<div class='col-md-12'>\
							<div class=form-check'>\
								<!--<button type='button' class='btn btn-primary' id='clearFilterBtn'>Clear Filters</button>-->\
								<!--<img src='images/clear-filter.png' class='clear-filter'>-->\
								<div id='clearFilterBtn' class='clear-filter'></div>\
							</div>\
						</div>\
					</div>\
					<div class='row'>\
						<div class='col-md-6 right'>\
							<button type='button' class='btn btn-primary' id='fSave'>Save</button>\
						</div>\
						<div class='col-md-6'>\
							<button type='button' class='btn btn-default' id='fCancel'>Cancel</button>\
						</div>\
					</div>\
					<div class='row footer-text'>\
						*Click all highlighted text to change options...<br>\
						*All conditions will be combined with a logical AND to filter the user list.\
					</div>\
				</div>\
			 </div>";
	$(html).appendTo("body");
	$(".filter-cover").show();
	
	let fdep = $("#fDepartment");
	fdep.append("<option value='0' selected>#NA...</option>");
	Object.keys(departmentsObj).forEach(function(idx) {
		op = departmentsObj[idx];
		fdep.append("<option value='"+op.Value+"'>"+op.Name+"</option>");
	});
	let ft = $("#fTitle");
	ft.append("<option value='0' selected>#NA...</option>");
	Object.keys(titlesObj).forEach(function(idx) {
		op = titlesObj[idx];
		ft.append("<option value='"+op.Value+"'>"+op.Name+"</option>");
	});
	let frm = $("#fRM");
	frm.append("<option value='#NA' selected>#NA...</option>");
	Object.keys(rmObj).forEach(function(idx) {
		op = rmObj[idx];
		(op.cn) ? frm.append("<option value='"+op.cn+"'>"+op.cn+"</option>") : "";
	});
	$(".span-spin").text(function() {
		let arr = $(this).data("options").split("|");
		let idx = $(this).data("idx");
		let colon = $(this).data("colon");
		return arr[idx]+((colon) ? ":" : "");
	});
	//
	populateFilters();
	//$("#fDepartment").add("#fTitle").add("#fRM").materialSelect();
	//
	$(".filter-cover").show();
	$("body").off("click", ".span-spin");
	$("body").on("click", ".span-spin", function(evt) {
		let arr = $(this).data("options").split("|");
		let idx = $(this).attr("data-idx");
		let lab = $(this).data("colon");
		(idx < arr.length-1) ? idx++ : idx=0;
		$(this).attr("data-idx", idx);
		$(this).text(arr[idx]+((lab) ? ":" : ""));
		let id = $(this).attr("id");
		let inp = "#"+$(this).data("input");
		if (id == "ssBirthDate" || id == "ssJoinDate") {
			if ($(this).text().trim() == "#NA") {
				$(inp).prop("disabled", "disabled");
			} else {
				$(inp).removeAttr("disabled");
			}
		}
		evt.stopImmediatePropagation();
		evt.stopPropagation();
	});
	$("#fBirthDate").add("#fJoinDate").datepicker({
		dateFormat: "dd-M-yy",
		constrainInput: true,
		changeYear: true,
		yearRange: "-60:+0",
		minDate: "-78y",
		maxDate: new Date()
	});
	//
	$("#fEmployeeID").on("blur", function() {
		let empId = $(this).val().trim().toUpperCase();
		$(this).val(empId);
	});
	//
	$("body").off("click", "#fCancel");
	$("body").on("click", "#fCancel", function() {
		$(".filter-cover").remove();
	});
	$("body").off("click", "#fSave");
	$("body").on("click", "#fSave", function() {
		let vf = validateFilters();
		if (vf) {
			return false;
		} else {
			filterObj = {};
			let fo = filterObj;
			fo.firstName = $("#fFirstName").val();
			fo.middleName = $("#fMiddleName").val();
			fo.lastName = $("#fLastName").val();
			fo.birthDate = {};
			fo.birthDate.operand = $("#ssBirthDate").text().trim();
			fo.birthDate.value = ($("#fBirthDate").val().length > 0) ? new Date($("#fBirthDate").val()) : "";
			fo.gender = $("#ssGender").attr("data-idx");
			fo.maritalStatus = $("#ssMaritalStatus").attr("data-idx");
			fo.mobile = $("#fMobile").val();
			fo.personalEmail = $("#fPersonalEmail").val();
			fo.officialEmail = $("#fOfficialEmail").val();
			fo.userName = $("#fUserName").val();
			fo.employeeID = $("#fEmployeeID").val();
			fo.joinDate = {};
			fo.joinDate.operand = $("#ssJoinDate").text();
			fo.joinDate.value = ($("#fJoinDate").val().length > 0) ? new Date($("#fJoinDate").val()) : "";
			fo.location = $("#ssLocation").text();
			fo.workType = $("#ssWorkType").text();
			fo.level = $("#ssLevel").text();
			let dep = $("#fDepartment").val();
			fo.department = (dep > 0) ? departmentsObj.filter(dept => dept.Value == dep)[0].Name : "";
			let tit = $("#fTitle").val();
			fo.title = (tit > 0) ? titlesObj.filter(title => title.Value == tit)[0].Name : "";
			fo.rm = $("#fRM").val();
			fo.userAD = $("#ssAD").attr("data-idx");
			fo.userAL = $("#ssAL").attr("data-idx");
			fo.userPNE = $("#ssPNE").attr("data-idx");
			fo.userUMCP = $("#ssUMCP").attr("data-idx");
			//
			//
			$(".filter-cover").remove();
			//
			updateFilterButtonStatus();
			//
			prepareFilterCondition();
			if (filterCondition.length > 0) {
				let statement = "usersObj = orgUsersObj.filter(uo => " + filterCondition + ")";
				console.log("statement:",statement);
				eval(statement);
			} else {
				usersObj = structuredClone(orgUsersObj);
			}
			updateUserList();
		}
	});
	//
	$("body").off("click", "#clearFilterBtn");
	$("body").on("click", "#clearFilterBtn", function() {
		showModal({
			title: "Clear filters",
			message: "Are you sure you want to clear all filters?",
			buttons: [
				{
					label: "Yes",
					type: AD.BUTTON_TYPES.PRIMARY,
					callback: function() {
						$("#myModal").add(".modal-backdrop").remove();
						filterObj = {};
						populateFilters();
					},
				},
				{
					label: "No",
					type: AD.BUTTON_TYPES.DEFAULT,
					callback: function() {
						$("#myModal").add(".modal-backdrop").remove();
					}
				}
			]
		});
	});
}
//
function updateFilterButtonStatus() {
	let fo = filterObj;
	if ((fo.firstName && fo.firstName.length > 0) ||
		(fo.middleName && fo.middleName.length > 0) ||
		(fo.lastName && fo.lastName.length > 0) ||
		(fo.birthDate && Object.keys(fo.birthDate) > 0 && fo.birthDate.operand != "#NA" && fo.birthDate.value > 0) ||
		(fo.gender && fo.gender > 0) ||
		(fo.maritalStatus && fo.maritalStatus > 0) ||
		(fo.mobile && fo.mobile.length > 0) ||
		(fo.personalEmail && fo.personalEmail.length > 0) ||
		(fo.officialEmail && fo.officialEmail.length > 0) ||
		(fo.userName && fo.userName.length > 0) ||
		(fo.employeeID && fo.employeeID.length > 0) ||
		(fo.joinDate && Object.keys(fo.joinDate) > 0 &&  fo.joinDate.operand != "#NA" && fo.joinDate.value > 0) ||
		(fo.location && fo.location != "#NA") ||
		(fo.workType && fo.workType != "#NA") ||
		(fo.level && fo.level != "#NA") ||
		(fo.department && fo.department.length > 0) ||
		(fo.title && fo.title.length > 0) ||
		(fo.rm && fo.rm != "#NA") ||
		(fo.userAD && fo.userAD > 0) ||
		(fo.userAL && fo.userAL > 0) ||
		(fo.userPNE && fo.userPNE > 0) ||
		(fo.userUMCP && fo.userUMCP > 0)) {
			$("#userTableFilterButton").addClass("on");
	} else {
			$("#userTableFilterButton").removeClass("on");
	}
}
//
function populateFilters() {
	let id = "";
	let fo = filterObj;
	$("#fFirstName").val(fo.firstName || "");
	$("#fMiddleName").val(fo.middleName || "");
	$("#fLastName").val(fo.lastName || "");
	(fo.birthDate) ? $("#ssBirthDate").text(fo.birthDate.operand || " = ") : "";
	id = $("#ssBirthDate").data("options").split("|").indexOf($("#ssBirthDate").text());
	$("#ssBirthDate").attr("data-idx", id);
	(fo.birthDate && fo.birthDate.operand != "#NA") ? $("#fBirthDate").val(formatDate(fo.birthDate.value || "")) : $("#fBirthDate").text("");
	$("#ssGender").text((fo.gender > 0) ? gendersObj.filter(gen => gen.Value == fo.gender)[0].Name : "#NA");
	$("#ssMaritalStatus").text((fo.maritalStatus > 0) ? maritalStatusObj.filter(ms => ms.Value == fo.maritalStatus)[0].Name : "#NA");
	$("#fMobile").val(fo.mobile || "");
	$("#fPersonalEmail").val(fo.personalEmail || "");
	$("#fOfficialEmail").val(fo.officialEmail || "");
	$("#fUserName").val(fo.userName || "");
	$("#fEmployeeID").val(fo.employeeID || "");
	(fo.joinDate) ? $("#ssJoinDate").text(fo.joinDate.operand || " = ") : "";
	id = $("#ssJoinDate").data("options").split("|").indexOf($("#ssJoinDate").text());
	$("#ssJoinDate").attr("data-idx", id);
	(fo.joinDate && fo.joinDate.operand != "#NA") ? $("#fJoinDate").val(formatDate(fo.joinDate.value || "")) : $("#fJoinDate").text("");
	$("#ssLocation").text(fo.location || "#NA").attr("data-idx", (fo.location == undefined || fo.location=="#NA") ? "0" : locationsObj.filter(loc => loc.Name == fo.location)[0].Value);
	$("#ssWorkType").text(fo.workType || "#NA").attr("data-idx", (fo.workType == undefined || fo.workType=="#NA") ? "0" : workTypesObj.filter(wt => wt.Name == fo.workType)[0].Value);
	$("#ssLevel").text((fo.level > 0) ? levelsObj.filter(lev => lev.Value == fo.level)[0].Name : "#NA");
	$("#fDepartment").val((fo.department) ? departmentsObj.filter(dep => dep.Name == fo.department)[0].Value : "0");
	$("#fTitle").val((fo.title) ? titlesObj.filter(tit => tit.Name == fo.title)[0].Value : "0");
	let rr = rmObj.filter(rep => rep.cn == fo.rm);
	rr = (rr.length > 0) ? rr[0].cn : "";
	// $("#fRM").val((fo.rm != " #NA ") ? rmObj.filter(rep => rep.cn == fo.rm)[0].cn : "0");
	if (fo.rm && fo.rm.trim() != "#NA") {
		let rr = rmObj.filter(function(rep) {
			if (rep.cn == fo.rm) {
				return true;
			}
		});
		$("#fRM").val((rr.length > 0) ? rr[0].cn : "#NA");
	}
	if ($("#ssBirthDate").text().trim() == "#NA") {
		$("#fBirthDate").attr("disabled", "disabled");
	}
	if ($("#ssJoinDate").text().trim() == "#NA") {
		$("#fJoinDate").attr("disabled", "disabled");
	}
	$("#ssAD").text(chkList.split("|")[fo.userAD] || chkList.split("|")[0]);
	$("#ssAL").text(chkList.split("|")[fo.userAL] || chkList.split("|")[0]);
	$("#ssPNE").text(chkList.split("|")[fo.userPNE] || chkList.split("|")[0]);
	$("#ssUMCP").text(chkList.split("|")[fo.userUMCP] || chkList.split("|")[0]);
}
//
function prepareFilterCondition() {
	filterCondition = ""
	let fo = filterObj;
	//
	if (fo.firstName) {
		filterCondition += "uo.givenName && uo.givenName.toLowerCase().indexOf('" + fo.firstName.toLowerCase() + "') >= 0 && ";
	}
	if (fo.middleName) {
		filterCondition += "uo.middleName && uo.middleName.toLowerCase().indexOf('" + fo.middleName.toLowerCase() + "') >= 0 && ";
	}
	if (fo.lastName) {
		filterCondition += "uo.sn && uo.sn.toLowerCase().indexOf('" + fo.lastName.toLowerCase() + "') >= 0 && ";
	}
	if (fo.birthDate && fo.birthDate.operand != "#NA") {
		filterCondition += "uo.wpBirthDate '" + fo.birthDate.operand + "convertISO2Date(" + uo.wpBirthDate + "') && ";
	}
	if (fo.gender > 0) {
		filterCondition += "uo.wpGender == '" + fo.gender + "' && ";
	}
	if (fo.maritalStatus > 0) {
		filterCondition += "uo.wpMaritalStatus == '" + fo.maritalStatus + "' &&";
	}
	if (fo.mobile) {
		filterCondition += "uo.mobile && uo.mobile.indexOf('" + fo.mobile + "') >= 0 && ";
	}
	if (fo.personalEmail) {
		filterCondition += "uo.wpPersonalEmail && uo.wpPersonalEmail.toLowerCase().indexOf('" + fo.personalEmail.toLowerCase() + "') >= 0 && ";
	}
	if (fo.OfficialEmail) {
		filterCondition += "uo.mail && uo.mail.toLowerCase().indexOf('" + fo.mail.toLowerCase() + "') >= 0 && ";
	}
	if (fo.userName) {
		filterCondition += "uo.sAMAccountName && uo.sAMAccountName.toLowerCase().indexOf('" + fo.userName.toLowerCase() + "') >= 0 && ";
	}
	if (fo.employeeID) {
		filterCondition += "uo.employeeID && uo.employeeID.toLowerCase().indexOf('" + fo.employeeID.toLowerCase() + "') >= 0 && ";
	}
	if (fo.joinDate && fo.joinDate.operand != "#NA") {
		filterCondition += "uo.wpJoinDate '" + fo.joinDate.operand + "convertISO2Date(" + uo.wpJoinDate + "') && ";
	}
	if (fo.location > 0) {
		filterCondition += "uo.physicalDeliveryOfficeName=='" + fo.location + "' &&";
	}
	if (fo.workType > 0) {
		filterCondition += "uo.wpWorkType=='" + fo.workType+ "' &&";
	}
	if (fo.level > 0) {
		filterCondition += "uo.wpLevel=='" + fo.level+ "' &&";
	}
	if (fo.department.length > 0) {
		filterCondition += "uo.department=='" + departmentsObj.filter(dep => dep.Name == fo.department)[0].Value + "' &&";
	}
	if (fo.title.length > 0) {
		filterCondition += "uo.title=='" + fo.title+ "' &&";
	}
	if (fo.rm.length > 0 && fo.rm != "#NA") {
		filterCondition += "uo.manager=='" + fo.rm+ "' &&";
	}
	if (fo.userAD && fo.userAD == 1) {
		let val = flagsObj.filter(flag => flag.Name == 'ACCOUNT_DISABLED')[0].Value;
		filterCondition += "(uo.userAccountControl & " + val + ") ==" + val + " &&";
	}
	if (fo.userAL && fo.userAL == 1) {
		let val = flagsObj.filter(flag => flag.Name == 'ACCOUNT_LOCKED')[0].Value;
		filterCondition += "(uo.userAccountControl & " + val + ") ==" + val + " &&";
	}
	if (fo.userPNE && fo.userPNE == 1) {
		let val = flagsObj.filter(flag => flag.Name == 'DONT_EXPIRE_PASSWORD')[0].Value;
		filterCondition += "(uo.userAccountControl & " + val + ") ==" + val + " &&";
	}
	if (fo.userUMCP && fo.userUMCP == 1) {
		filterCondition += "uo.pwdLastSet == 0 &&";
	} else if (fo.UMCP && fo.userUMCP == 2) {
		filterCondition += "uo.pwdLastSet > 0 &&";
	}
	
	filterCondition = filterCondition.slice(0,-3);
	return filterCondition;
}
function showMessage(msg) {
	/****************************
	msg: {
		modal: boolean,
		type: "success/warning/error",
		message: "your message to display",
		autoHideTimeout: milliseconds to hide / 0 to show and click to remove
		callback: function()
	}
	
	****************************/
	$(".cover").remove();
	let cover = "";
	let html = "";
	let typeClass = "";
	
	switch (msg.type) {
		case AD.INFO.SUCCESS:
			typeClass = " msg-success";
			break;
		case AD.INFO.WARNING:
			typeClass = " msg-warning";
			break;
		case AD.INFO.ERROR:
			typeClass = " msg-error";
			break;
		default:
			typeClass = " msg-warning";
			break;
			
	}	
	
	html += "<div class='msg-outer-box" + typeClass + "'>\
				<div class='msg-inner-box'>" + msg.message + "</div>\
			</div>";
		
	cover = $("<div class='cover'></div>");
	if (msg.modal) {
		cover.appendTo("body");
		$(html).appendTo($("body"));
	} else {
		$(html).appendTo("body");
	}
	$(".cover").show();
	if (msg.autoHideTimeout) {
		setTimeout(function() {
			$(".cover").add(".msg-outer-box").remove();
			if (msg.callback && (typeof msg.callback === "function")) {
				msg.callback();
			}
		}, msg.autoHideTimeout);
	} else {
		$(".cover, .msg-outer-box").off("click").on("click", function() {
			$(".cover").add(".msg-outer-box").remove();
			if (msg.callback && (typeof msg.callback === "function")) {
				msg.callback();
			}
		});
	}
}
//
function hideMessage() {
	($(".cover").length) ? $(".cover").remove() : $(".msg-outer").remove();
}
//
function showModal(obj) {
	/****************************
	obj: {
		title: "",
		message: "your message to display",
		buttons [
		{
			label: "",
			type: AD.BUTTON_TYPES.PRIMARY / AD.BUTTON_TYPES.SECONDARY
			callback: function()
		}
	}
	
	****************************/
	let html = "<div id='myModal' class='modal fade' role='dialog'>\
					<div class='modal-dialog'>\
						<div class='modal-content'>\
							<div class='modal-header'>\
								<h4 class='modal-title'></h4>\
								<!-- <button type='button' class='close' data-dismiss='modal'>&times;</button> -->\
							</div>\
							<div class='modal-body'>\
								<p></p>\
							</div>\
							<div class='modal-footer'>\
								<div style='margin: 0 auto'></div>\
							</div>\
						</div>\
					</div>\
				</div>";
	$(html).appendTo("body");
	$(".modal-title").html(obj.title);
	$(".modal-body>p").html(obj.message);
	let ht = "";
	$(".modal-footer>div").empty();
	obj.buttons.forEach((but, idx) => {
		let butClass = (but.type && but.type == AD.BUTTON_TYPES.PRIMARY) ? " btn-primary" : " btn-default";
		ht = "<button type='button' class='btn modal-button" + butClass + "' data-dismiss='modal' data-idx='"+idx+"'>"+but.label+"</button>&nbsp;&nbsp;&nbsp;";
		$(ht).appendTo(".modal-footer>div");
	});
	$(".modal-button").off("click").on("click", function() {
		let idx = $(this).data("idx");
		$("#myModal").modal('hide');
		$("#myModal").on("hidden.bs.modal", function() {
			$("#myModal").add(".modal-backdrop").remove();
		});
		(typeof obj.buttons[idx].callback === "function") ? obj.buttons[idx].callback() : "";
	});
	$("#myModal").modal({backdrop: "static"});
}
//
function hideModal() {
	
}
//
function formatDate(dd) {
	if(!dd) {
		return;
	}
	const day = dd.getDate().toString().padStart(2, '0'); // Ensures 2 digits
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const month = monthNames[dd.getMonth()];
    const year = dd.getFullYear();
    return `${day}-${month}-${year}`;
}
function convertISO2Date(str) {
	let yy = parseInt(str.substr(0,4));
	let mm = parseInt(str.substr(4,2))-1;
	let dd = parseInt(str.substr(6,2));
	return (new Date(yy, mm, dd));
}
//
function validateForm(action) {
	let err = false;
	
	let fn = $("#iFirstName");
	let mn = $("#iMiddleName");
	let ln = $("#iLastName");
	let bd = $("#iBirthDate");
	let ge = $("#iGender");
	let ms = $("#iMaritalStatus");
	let mo = $("#iMobile");
	let pe = $("#iPersonalEmail");
	let dn = $("#iDisplayName");
	let oe = $("#iOfficialEmail");
	let un = $("#iUserName");
	let ip = $("#iPassword");
	let cp = $("#cPassword");
	let ei = $("#iEmployeeID");
	let jd = $("#iJoinDate");
	let lo = $("#iLocation");
	let wt = $("#iWorkType");
	let le = $("#iLevel");
	let de = $("#iDepartment");
	let ti = $("#iTitle");
	let rm = $("#iRM");
	
	if (fn.val().length == 0) {
		setError(fn, "First name cannot be blank");
		err = true;
	} else {
		clearError(fn);
	}
	if (ln.val().length == 0) {
		setError(ln, "Last name cannot be blank");
		err = true;
	} else {
		clearError(ln);
	}
	if(bd.val().length == 0) {
		setError(bd, "Birth Date is mandatory");
		err = true;
	} else {
		clearError(bd);
	}
	if(ge.val() == null) {
		setError(ge, "Please select Gender");
		err = true;
	} else {
		clearError(ge);
	}
	if(ms.val() == null) {
		setError(ms, "Please select Marital Status");
		err = true;
	} else {
		clearError(ms);
	}
	if (mo.val().length != 10) {
		setError(mo, "Invalid Mobile number");
		err = true;
	} else {
		clearError(mo);
	}
	if (pe.val().length == 0) {
		setError(pe, "Personal email is mandatory");
		err = true;
	} else {
		if (!validateEmail(pe.val())) {
			setError(pe, "Invalid personal email");
		} else {
			clearError(pe);
		}
	}
	// Be at least six characters in length
	// Contain characters from three of the following four categories:
	// English uppercase characters (A through Z)
	// English lowercase characters (a through z)
	// Base 10 digits (0 through 9)
	// Non-alphabetic characters (for example, !, $, #, %)
	// Complexity requirements are enforced when passwords are changed or created.
	if (action == AD.ACTIONS.ADD_USER) {
		if (!validatePassword(ip)) {
			setError(ip, "Invalid password!");
			err = true;
		} else {
			clearError(ip);
			if (ip.val() != cp.val()) {
				setError(cp, "Passwords do not match");
				err = true;
			} else {
				clearError(cp);
			}
		}
	}
	if (action == AD.ACTIONS.ADD_USER) {
		if (usersObj.filter(user => user.employeeID == ei.val()).length > 0) {
			setError(ei, "Employee ID already exists");
			err = true;
		} else if(ei.val().length == 0) {
			setError(ei, "Please enter the Employee ID");
			err = true;
		} else {
			clearError(ei);
		}
	} else {
		if(ei.val().length == 0) {
			setError(ei, "Please enter the Employee ID");
			err = true;
		} else {
			clearError(ei);
		}
	}
	if(jd.val().length == 0) {
		setError(jd, "Joining Date is mandatory");
		err = true;
	} else {
		clearError(jd);
	}
	if(lo.val() == null) {
		setError(lo, "Please select the Location");
		err = true;
	} else {
		clearError(lo);
	}
	if(wt.val() == null) {
		setError(wt, "Please select the Work Type");
		err = true;
	} else {
		clearError(wt);
	}
	if(le.val() == null) {
		setError(le, "Please select the Level");
		err = true;
	} else {
		clearError(le);
	}
	if(de.val() == null) {
		setError(de, "Please select the Department");
		err = true;
	} else {
		clearError(de);
	}
	if(ti.val() == null) {
		setError(ti, "Please select the Title");
		err = true;
	} else {
		clearError(ti);
	}
	if(rm.val() == null) {
		setError(rm, "Please select the Reporting Manager");
		err = true;
	} else {
		clearError(rm);
	}
	//
	return err;
}
//
function validateFilters() {
	let err = false;
	
	let bd = $("#fBirthDate");
	let pe = $("#fPersonalEmail");
	let oe = $("#fOfficialEmail");
	let jd = $("#fJoinDate");
	if ($("#ssBirthDate").text().trim() != "#NA") {
		if ($(bd).val().length == 0) {
			err = true;
			setError(bd, "Please enter/select the Birth Date to filter", "f");
		} else {
			clearError(bd, "f");
		}
	} else {
		clearError(bd, "f");
	}
	if ($("#ssJoinDate").text().trim() != "#NA") {
		if ($(jd).val().length == 0) {
			err = true;
			setError(jd, "Please enter/select the Joining Date to filter", "f");
		} else {
			clearError(jd, "f");
		}
	} else {
		clearError(jd, "f");
	}
	if ($(pe).val().length > 0) {
		if (!validateEmail(pe.val())) {
			err = true;
			setError(pe, "Invalid Personal Email address", "f");
		} else {
			clearError(pe, "f");
		}
	} else {
		clearError(pe, "f");
	}
	if ($(oe).val().length > 0) {
		if (!validateEmail(oe.val())) {
			err = true;
			setError(oe, "Invalid Official Email address", "f");
		} else {
			clearError(oe, "f");
		}
	} else {
		clearError(oe, "f");
	}
	return err;
}
//
function setError(el, msg, type) {
	let elm = "";
	if (type == "f") {
		elm = el.closest("div.col-md-4");
		elm.attr("data-error", msg);
		elm.addClass("error");
	} else {
		el.closest("div.md-form").attr("data-error", msg).addClass("error")
	}
}
//
function clearError(el, type) {
	if (type == "f") {
		el.closest(".col-md-4").removeClass("error");
	} else {
		el.closest(".md-form").removeClass("error");
	}
}
//
function validatePassword(el) {
	const value = el.val();
	
	if (value.length < 6) return false;
	
	const uppercase = /[A-Z]/;
	const lowercase = /[a-z]/;
	const digits = /[0-9]/;
	const specialChars = /[^A-Za-z0-9]/;
	
	let categoriesCount = 0;
	if (uppercase.test(value)) categoriesCount++;
	if (lowercase.test(value)) categoriesCount++;
	if (digits.test(value)) categoriesCount++;
	if (specialChars.test(value)) categoriesCount++;

	// Check if at least three categories are present
	return categoriesCount >= 3;
}
//
function validateEmail(email) {
	// var re = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
	// var re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
	var re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
	return re.test(email);
}
//
