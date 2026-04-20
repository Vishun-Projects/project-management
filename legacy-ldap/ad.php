<?php
ldap_set_option(NULL, LDAP_OPT_DEBUG_LEVEL, 7);
ldap_set_option(NULL, LDAP_OPT_X_TLS_REQUIRE_CERT, 0); // 0 = LDAP_OPT_X_TLS_NEVER
// ldap_set_option(NULL, LDAP_OPT_X_TLS_CACERTFILE, 'd:\xampp\php\certs\ad.pem');

// LDAP server and authentication details
$ldap_host = 'ldaps://WP-DC1.WPSGP.LOCAL';
$ldap_port = 636;  // 389=LDAP / 636=LDAPS
$ldap_admin_dn = 'CN=LDAP User,CN=Users,DC=WPSGP,DC=LOCAL';  // Bind DN
$ldap_admin_password = 'Vikroli@123';
$base_dn = 'DC=WPSGP,DC=LOCAL';
$localID = '@wpsgp.com';

// Database server and authentication details
$dbHost = 'localhost';
$dbUsername = 'root';
$dbPassword = '';
$dbName = 'bugtool';

if (!isset($_SESSION['AD'])) {
	header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
	header('Cache-Control: post-check=0, pre-check=0', false);
	header('Pragma: no-cache');
	$constFile = 'ad.json';
	$str = file_get_contents($constFile);
	$err = error_get_last();
	$AD = json_decode($str, false);
	$_SESSION['AD'] = $AD;
}

$ldapCon = '';
$dbCon = '';
$Statics = '';

$Action = $_POST['Action'];

switch ($Action) {
	case $AD->ACTIONS->GET_ALL:
		// errorLog("Search All");
		$ent = SearchAll();
		// errorLog("Search All");
		$Statics = GetAllStatics();
		$ret = array(
			'users' => $ent,
			'statics' => $Statics
		);
		// errorLog("Received All");
		echo json_encode($ret);
		break;

	case $AD->ACTIONS->ADD_USER:
		$FirstName = $_POST['FirstName'];
		$MiddleName = $_POST['MiddleName'];
		$LastName = $_POST['LastName'];
		$BirthDate = $_POST['BirthDate'];
		$Gender = $_POST['Gender'];
		$MaritalStatus = $_POST['MaritalStatus'];
		$Mobile = $_POST['Mobile'];
		$PersonalEmail = $_POST['PersonalEmail'];
		$DisplayName = $_POST['DisplayName'];
		$OfficialEmail = $_POST['OfficialEmail'];
		$UserName = $_POST['UserName'];
		$Password = $_POST['Password'];
		$EmployeeID = $_POST['EmployeeID'];
		$JoinDate = $_POST['JoinDate'];
		$Location = $_POST['Location'];
		$WorkType = $_POST['WorkType'];
		$Level = $_POST['Level'];
		$Department = $_POST['Department'];
		$Title = $_POST['Title'];
		$RM = $_POST['RM'];
		$UAC = $_POST['UAC'];
		$ret = AddUser();
		echo json_encode($ret);
		break;

	case $AD->ACTIONS->EDIT_USER:
		$FirstName = $_POST['FirstName'];
		$MiddleName = $_POST['MiddleName'];
		$LastName = $_POST['LastName'];
		$BirthDate = $_POST['BirthDate'];
		$Gender = $_POST['Gender'];
		$MaritalStatus = $_POST['MaritalStatus'];
		$Mobile = $_POST['Mobile'];
		$PersonalEmail = $_POST['PersonalEmail'];
		$DisplayName = $_POST['DisplayName'];
		$OfficialEmail = $_POST['OfficialEmail'];
		$UserName = $_POST['UserName'];
		$Password = $_POST['Password'];
		$EmployeeID = $_POST['EmployeeID'];
		$JoinDate = $_POST['JoinDate'];
		$Location = $_POST['Location'];
		$WorkType = $_POST['WorkType'];
		$Level = $_POST['Level'];
		$Department = $_POST['Department'];
		$Title = $_POST['Title'];
		$RM = $_POST['RM'];
		$UAC = $_POST['UAC'];
		$ret = EditUser();
		echo json_encode($ret);
		break;

	case $AD->ACTIONS->DELETE_USER:
		$DisplayName = $_POST['DisplayName'];
		$UserDN = 'CN=' . $DisplayName . ",CN=Users,$base_dn";
		$ret = DeleteUser();
		echo json_encode($ret);
		break;

	case $AD->ACTIONS->RESET_PASSWORD:
		$DisplayName = $_POST['DisplayName'];
		$UserDN = 'CN=' . $DisplayName . ",CN=Users,$base_dn";
		$Password = $_POST['Password'];
		$OrgUAC = $_POST['OrgUAC'];
		$NormalAccount = $_POST['NormalAccount'];
		$ret = ResetPassword();
		echo json_encode($ret);
		break;

	case $AD->ACTIONS->ADD_DROPDOWN:
		break;

	case $AD->ACTIONS->EDIT_FLAG:
		$UserDN = 'CN=' . $_POST['DN'] . ",CN=Users,$base_dn";
		$Who = $_POST['Who'];
		$Value = $_POST['Value'];
		$On = $_POST['On'];
		$UAC = $_POST['UAC'];
		$ret = EditFlag();
		echo json_encode($ret);
		break;
}

// Connect to Database
function dbConnect()
{
	global $dbCon, $dbHost, $dbUsername, $dbPassword, $dbName;
	$dbCon = new mysqli($dbHost, $dbUsername, $dbPassword, $dbName) or die('Could not connect database');
	if (!$dbCon) {
		echo 'Error: Unable to connect to MySQL.' . PHP_EOL;
		echo 'Debugging errno: ' . mysqli_connect_errno() . PHP_EOL;
		echo 'Debugging error: ' . mysqli_connect_error() . PHP_EOL;
		exit;
	}
}

function dbClose()
{
	global $dbCon;
	$dbCon->close();
}

// Connect to LDAP server
function ldapConnect()
{
	global $ldap_host, $ldap_port, $ldapCon, $ldap_admin_dn, $ldap_admin_password;
	putenv('LDAPTLS_REQCERT=never');
	$ldapCon = ldap_connect($ldap_host, $ldap_port);
	if (!$ldapCon) {
		die('Could not connect to LDAP server.');
		// errorLog("Could not connect!");
	}
	ldap_set_option($ldapCon, LDAP_OPT_PROTOCOL_VERSION, 3);
	ldap_set_option($ldapCon, LDAP_OPT_REFERRALS, 0);

	// Bind with admin credentials
	if (!ldap_bind($ldapCon, $ldap_admin_dn, $ldap_admin_password)) {
		die('LDAP bind failed: ' . ldap_error($ldapCon));
	}
	// ldap_get_option($ldapCon, LDAP_OPT_X_TLS_PROTO_MIN, $opt);
	// errorLog("Options:::");
	// errorLog($opt);
}

function ldapClose()
{
	global $ldapCon;
	ldap_unbind($ldapCon);
}

//
// --------------------------
// CREATE user
function AddUser()
{
	global $AD, $base_dn, $ldapCon, $FirstName, $MiddleName, $LastName, $BirthDate, $Gender, $MaritalStatus, $Mobile, $PersonalEmail, $DisplayName, $OfficialEmail, $UserName, $Password, $EmployeeID, $JoinDate, $Location, $WorkType, $Level, $Department, $Title, $RM, $UAC;
	ldapConnect();
	ldap_set_option($ldapCon, LDAP_OPT_DEBUG_LEVEL, 7);
	$ret = array();
	$new_user_dn = 'CN=' . $DisplayName . ",CN=Users,$base_dn";
	// $new_user = [
	// ];
	$new_user = [
		'objectClass' => ['top', 'person', 'organizationalPerson', 'user'],
		'givenName' => $FirstName,
		'middleName' => $MiddleName,
		'cn' => $DisplayName,
		'sn' => $LastName,
		'wpBirthDate' => $BirthDate,
		'wpGender' => $Gender,
		'wpMaritalStatus' => $MaritalStatus,
		'mobile' => $Mobile,
		'wpPersonalEmail' => $PersonalEmail,
		'displayName' => $DisplayName,
		'mail' => $OfficialEmail,
		'userPrincipalName' => $UserName . $AD->GLOBAL->LOCAL_DOMAIN,
		'employeeID' => $EmployeeID,
		'wpJoinDate' => $JoinDate,
		'physicalDeliveryOfficeName' => $Location,
		'wpWorkType' => $WorkType,
		'wpLevel' => $Level,
		'department' => $Department,
		'title' => $Title,
		'manager' => $RM,
		'sAMAccountName' => $UserName,
		'userAccountControl' => $UAC
	];

	$new_user = array_filter($new_user, function ($value) {
		return $value !== '';
	});

	// errorLog($ldapCon);
	// errorLog($new_user_dn);
	// errorLog($new_user);
	if (ldap_add($ldapCon, $new_user_dn, $new_user)) {
		// echo "User created successfully.\n";

		// $Password = "\" . $Password . "\"";  // Password enclosed in quotes
		$Password = "\"$Password\"";  // Password enclosed in quotes
		$Password = mb_convert_encoding($Password, 'UTF-16LE');  // Encode to UTF-16LE

		$entry = [];
		$entry['unicodePwd'] = [$Password];

		if (ldap_modify($ldapCon, $new_user_dn, $entry)) {
			// echo "Password set successfully.\n";
			$val = (int) $UAC - 2;

			ldap_modify($ldapCon, $new_user_dn, ['userAccountControl' => $val]);
			// Optionally, force the user to change password on next logon
			ldap_modify($ldapCon, $new_user_dn, ['pwdLastSet' => '0']);
			$ret = [
				'code' => 0,
				'message' => 'User created successfully'
			];
		} else {
			$ret = [
				'code' => 1,
				'message' => 'Failed to set password:' . ldap_error($ldapCon)
			];
		}
	} else {
		$ret = [
			'code' => 1,
			'message' => 'Failed to create user:' . ldap_error($ldapCon)
		];
	}
	return $ret;
}

// --------------------------
// UPDATE user
function EditUser()
{
	global $AD, $base_dn, $ldapCon, $FirstName, $MiddleName, $LastName, $BirthDate, $Gender, $MaritalStatus, $Mobile, $PersonalEmail, $DisplayName, $OfficialEmail, $UserName, $Password, $EmployeeID, $JoinDate, $Location, $WorkType, $Level, $Department, $Title, $RM, $UAC;
	ldapConnect();
	ldap_set_option($ldapCon, LDAP_OPT_DEBUG_LEVEL, 7);
	$ret = array();
	$edit_user_dn = 'CN=' . $DisplayName . ",CN=Users,$base_dn";
	$edit_user = [
		['attrib' => 'givenName', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$FirstName]],
		['attrib' => 'sn', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$LastName]],
		['attrib' => 'wpBirthDate', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$BirthDate]],
		['attrib' => 'wpGender', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$Gender]],
		['attrib' => 'wpMaritalStatus', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$MaritalStatus]],
		['attrib' => 'mobile', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$Mobile]],
		['attrib' => 'wpPersonalEmail', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$PersonalEmail]],
		['attrib' => 'employeeID', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$EmployeeID]],
		['attrib' => 'wpJoinDate', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$JoinDate]],
		['attrib' => 'physicalDeliveryOfficeName', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$Location]],
		['attrib' => 'wpWorkType', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$WorkType]],
		['attrib' => 'wpLevel', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$Level]],
		['attrib' => 'department', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$Department]],
		['attrib' => 'title', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$Title]],
		['attrib' => 'manager', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$RM]]
	];
	if (strlen($MiddleName) > 0) {
		array_push($edit_user, ['attrib' => 'middleName', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$MiddleName]]);
	}
	// errorLog($edit_user);
	/*"displayName" => $DisplayName,
	"mail" => $OfficialEmail,
	"userPrincipalName" => $UserName . $AD->GLOBAL->LOCAL_DOMAIN,
	"sAMAccountName" => $UserName,*/
	// $modifications = [
	// ["attrib" => "displayName", "modtype" => LDAP_MODIFY_BATCH_REPLACE, "values" => ["John D"]]
	// ];
	if (ldap_modify_batch($ldapCon, $edit_user_dn, $edit_user)) {
		$ret = [
			'code' => 0,
			'message' => 'User details updated successfully'
		];
	} else {
		$ret = [
			'code' => 1,
			'message' => 'Failed to update user details'
		];
	}
	return $ret;
}

// --------------------------
// DELETE user
function DeleteUser()
{
	global $UserDN, $ldapCon;

	ldapConnect();
	ldap_set_option($ldapCon, LDAP_OPT_DEBUG_LEVEL, 7);

	if (ldap_delete($ldapCon, $UserDN)) {
		$ret = [
			'code' => 0,
			'message' => 'User deleted successfully'
		];
	} else {
		$ret = [
			'code' => 0,
			'message' => 'Failed to delete user: ' . ldap_error($ldapCon)
		];
	}
	return $ret;
}

//
function ResetPassword()
{
	global $UserDN, $DisplayName, $OrgUAC, $NormalAccount, $Password, $base_dn, $ldapCon;
	//
	ldapConnect();
	ldap_set_option($ldapCon, LDAP_OPT_DEBUG_LEVEL, 7);
	$ret = array();
	$edit_user_dn = 'CN=' . $DisplayName . ",CN=Users,$base_dn";
	$edit_user = [
		['attrib' => 'userAccountControl', 'modtype' => LDAP_MODIFY_BATCH_REPLACE, 'values' => [$NormalAccount]]
	];

	if (/* ldap_modify_batch($ldapCon, $edit_user_dn, $edit_user) */ true) {
		$Password = "\"$Password\"";  // Password enclosed in quotes
		$Password = mb_convert_encoding($Password, 'UTF-16LE');  // Encode to UTF-16LE

		$entry = [];
		$entry['unicodePwd'] = [$Password];

		if (ldap_modify($ldapCon, $edit_user_dn, $entry)) {
			// echo "Password set successfully.\n";
			$val = (int) $OrgUAC;

			// ///////////////ldap_modify($ldapCon, $edit_user_dn, ["userAccountControl" => $val]);
			// Optionally, force the user to change password on next logon
			// ldap_modify($ldapCon, $edit_user_dn, ["pwdLastSet" => "0"]);
			$ret = [
				'code' => 0,
				'message' => 'Password successfully reset'
			];
		} else {
			$ret = [
				'code' => 1,
				'message' => 'System Error! Unable to reset password.' . ldap_error($ldapCon)
			];
		}
	} else {
		$ret = [
			'code' => 1,
			'message' => 'System Error! Unable to reset password.' . ldap_error($ldapCon)
		];
	}

	return $ret;
}

//
function EditFlag()
{
	global $UserDN, $Who, $Value, $On, $UAC, $ldapCon;
	// errorLog("---------------------------");
	// errorLog([
	// "UserDN" => $UserDN,
	// "Who" => $Who,
	// "Value" => $Value,
	// "On" => $On,
	// "UAC" => $UAC
	// ]);
	// errorLog("Value=".$Value);
	switch ($Who) {
		case 'ad':
			$flag = 'userAccountControl';
			$Value = ($On == 'true') ? -$Value : $Value;
			$Value = $UAC + $Value;
			break;
		case 'al':
			$flag = 'lockoutTime';
			$Value = 0;
			break;
		case 'pne':
			$flag = 'userAccountControl';
			$Value = ($On == 'true') ? -$Value : $Value;
			$Value = $UAC + $Value;
			break;
		case 'uccp':
			$flag = 'userAccountControl';
			$Value = ($On == 'true') ? -$Value : $Value;
			$Value = $UAC + $Value;
			break;
		case 'umcp':
			$flag = 'pwdLastSet';
			$Value = ($On == 'true') ? -1 : 0;
			break;
	}
	// errorLog("Value=".$Value);

	$modDetails = [
		"$flag" => [$Value]
	];

	// errorLog("$flag");
	// errorLog($UserDN);
	// errorLog($modDetails);
	ldapConnect();

	if (ldap_modify($ldapCon, $UserDN, $modDetails)) {
		$ret = [
			'code' => 0,
			'message' => 'User settings updated successfully',
			'UAC' => $Value
		];
	} else {
		$ret = [
			'code' => 1,
			'message' => 'Failed to update user settings: ' . ldap_error($ldapCon)
		];
	}
	return $ret;
}

// --------------------------
// READ/Retrieve user attributes
function ReadAttributes()
{
	$filter = '(sAMAccountName=johndoe)';
	$attributes = ['cn', 'displayName', 'mail'];
	$search = ldap_search($ldapCon, $base_dn, $filter, $attributes);
	if ($search) {
		$entries = ldap_get_entries($ldapCon, $search);
		if ($entries['count'] > 0) {
			echo "User info:\n";
			print_r($entries[0]);
		} else {
			echo "User not found.\n";
		}
	} else {
		echo 'Search failed: ' . ldap_error($ldapCon) . "\n";
	}
}

// --------------------------
function SearchAll()
{
	global $ldapCon, $ldap_host, $base_dn;

	ldapConnect();

	$filter = '(&(objectClass=user)(!(objectClass=computer)))';

	$my_attributes = [
		'employeeID',
		'cn',
		'displayName',
		'givenName',
		'middleName',
		'sn',
		'physicalDeliveryOfficeName',
		'wpJoinDate',
		'mail',
		'title',
		'department',
		'company',
		'manager',
		'mobile',
		'sAMAccountName',
		'wpLevel',
		'wpBirthDate',
		'wpGender',
		'wpMaritalStatus',
		'wpPersonalEmail',
		'wpWorkType',
		'wpClientEmail',
		'distinguishedName',
		'userAccountControl',
		'lockoutTime',
		'pwdLastSet',
		'lastLogon',
		'description'
	];

	// Search the directory
	$search = ldap_search($ldapCon, $base_dn, $filter, $my_attributes);
	if (!$search) {
		die('LDAP search failed: ' . ldap_error($ldapCon));
	}

	$retVal = array();

	$entries = ldap_get_entries($ldapCon, $search);  // Get first entry resource

	for ($entry = ldap_first_entry($ldapCon, $search);
			$entry !== false;
			$entry = ldap_next_entry($ldapCon, $entry)) {
		$attributes = ldap_get_attributes($ldapCon, $entry);

		$attrAssoc = [];
		$adminFound = false;
		for ($i = 0; $i < $attributes['count']; $i++) {
			$attrName = $attributes[$i];
			if ($attrName == 'objectSid' || $attrName == 'objectGUID') {
				continue;
			}
			if ($attrName == 'description' && $attributes['description'][0] == 'Admin') {
				$adminFound = true;
				continue;
			}
			$values = [];

			for ($j = 0; $j < $attributes[$attrName]['count']; $j++) {
				$values[] = $attributes[$attrName][$j];
			}

			$attrAssoc[$attrName] = count($values) === 1 ? $values[0] : $values;
		}
		if ($adminFound) {
			continue;
		}
		$retVal[] = $attrAssoc;
	}

	ldapClose();
	return $retVal;
}

//
function GetAllStatics()
{
	global $dbCon;

	dbConnect();
	$sql = 'SELECT *
			FROM adstatics
			ORDER BY Type, Value';
	$stmt = $dbCon->prepare($sql);
	$stmt->execute();
	$result = $stmt->get_result();
	$result = $result->fetch_all(MYSQLI_ASSOC);
	dbClose();

	return $result;
}

// --------------------------
function errorLog($msg)
{
	$file = 'error.log';
	// $msg = (string) $msg;
	$out = print_r($msg, true) . "\n" . "\n";
	error_log($out, 3, $file);
}
?>
