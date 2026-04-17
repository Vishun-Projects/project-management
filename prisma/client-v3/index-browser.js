
Object.defineProperty(exports, "__esModule", { value: true });

const {
  Decimal,
  objectEnumValues,
  makeStrictEnum,
  Public,
  getRuntime,
  skip
} = require('./runtime/index-browser.js')


const Prisma = {}

exports.Prisma = Prisma
exports.$Enums = {}

/**
 * Prisma Client JS version: 5.22.0
 * Query Engine version: 605197351a3c8bdd595af2d2a9bc3025bca48ea2
 */
Prisma.prismaVersion = {
  client: "5.22.0",
  engine: "605197351a3c8bdd595af2d2a9bc3025bca48ea2"
}

Prisma.PrismaClientKnownRequestError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientKnownRequestError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)};
Prisma.PrismaClientUnknownRequestError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientUnknownRequestError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientRustPanicError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientRustPanicError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientInitializationError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientInitializationError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.PrismaClientValidationError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`PrismaClientValidationError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.NotFoundError = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`NotFoundError is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.Decimal = Decimal

/**
 * Re-export of sql-template-tag
 */
Prisma.sql = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`sqltag is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.empty = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`empty is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.join = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`join is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.raw = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`raw is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.validator = Public.validator

/**
* Extensions
*/
Prisma.getExtensionContext = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`Extensions.getExtensionContext is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}
Prisma.defineExtension = () => {
  const runtimeName = getRuntime().prettyName;
  throw new Error(`Extensions.defineExtension is unable to run in this browser environment, or has been bundled for the browser (running in ${runtimeName}).
In case this error is unexpected for you, please report it in https://pris.ly/prisma-prisma-bug-report`,
)}

/**
 * Shorthand utilities for JSON filtering
 */
Prisma.DbNull = objectEnumValues.instances.DbNull
Prisma.JsonNull = objectEnumValues.instances.JsonNull
Prisma.AnyNull = objectEnumValues.instances.AnyNull

Prisma.NullTypes = {
  DbNull: objectEnumValues.classes.DbNull,
  JsonNull: objectEnumValues.classes.JsonNull,
  AnyNull: objectEnumValues.classes.AnyNull
}



/**
 * Enums
 */

exports.Prisma.TransactionIsolationLevel = makeStrictEnum({
  ReadUncommitted: 'ReadUncommitted',
  ReadCommitted: 'ReadCommitted',
  RepeatableRead: 'RepeatableRead',
  Serializable: 'Serializable'
});

exports.Prisma.ProjectScalarFieldEnum = {
  id: 'id',
  shortId: 'shortId',
  name: 'name',
  status: 'status',
  priority: 'priority',
  priorityColor: 'priorityColor',
  owner: 'owner',
  ownerImg: 'ownerImg',
  repositoryUrl: 'repositoryUrl',
  techStack: 'techStack',
  wipLimits: 'wipLimits',
  progress: 'progress',
  createdAt: 'createdAt'
};

exports.Prisma.TaskScalarFieldEnum = {
  id: 'id',
  shortId: 'shortId',
  projectId: 'projectId',
  title: 'title',
  status: 'status',
  priority: 'priority',
  assignee: 'assignee',
  assigneeImg: 'assigneeImg',
  columnId: 'columnId',
  type: 'type',
  epicId: 'epicId',
  storyPoints: 'storyPoints',
  prLink: 'prLink',
  environment: 'environment',
  severity: 'severity',
  description: 'description',
  reproSteps: 'reproSteps',
  acceptanceCriteria: 'acceptanceCriteria',
  isRegression: 'isRegression',
  dueDate: 'dueDate',
  createdAt: 'createdAt',
  sprintId: 'sprintId'
};

exports.Prisma.EpicScalarFieldEnum = {
  id: 'id',
  shortId: 'shortId',
  projectId: 'projectId',
  title: 'title',
  description: 'description',
  status: 'status',
  createdAt: 'createdAt'
};

exports.Prisma.SubtaskScalarFieldEnum = {
  id: 'id',
  taskId: 'taskId',
  title: 'title',
  isCompleted: 'isCompleted',
  createdAt: 'createdAt'
};

exports.Prisma.CommentScalarFieldEnum = {
  id: 'id',
  taskId: 'taskId',
  userId: 'userId',
  content: 'content',
  createdAt: 'createdAt'
};

exports.Prisma.UserScalarFieldEnum = {
  id: 'id',
  shortId: 'shortId',
  name: 'name',
  email: 'email',
  passwordHash: 'passwordHash',
  roleId: 'roleId',
  status: 'status',
  mfaEnabled: 'mfaEnabled',
  mfaSecret: 'mfaSecret',
  imgUrl: 'imgUrl',
  bio: 'bio',
  settings: 'settings',
  subscription: 'subscription',
  createdAt: 'createdAt'
};

exports.Prisma.ProjectModuleScalarFieldEnum = {
  id: 'id',
  projectId: 'projectId',
  parentId: 'parentId',
  name: 'name',
  description: 'description',
  createdAt: 'createdAt'
};

exports.Prisma.TestCaseTemplateScalarFieldEnum = {
  id: 'id',
  name: 'name',
  fields: 'fields',
  createdAt: 'createdAt'
};

exports.Prisma.TestCaseScalarFieldEnum = {
  id: 'id',
  shortId: 'shortId',
  moduleId: 'moduleId',
  templateId: 'templateId',
  creatorId: 'creatorId',
  title: 'title',
  priority: 'priority',
  status: 'status',
  isLocked: 'isLocked',
  data: 'data',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.TestCaseHistoryScalarFieldEnum = {
  id: 'id',
  testCaseId: 'testCaseId',
  data: 'data',
  changedBy: 'changedBy',
  createdAt: 'createdAt'
};

exports.Prisma.TestRunScalarFieldEnum = {
  id: 'id',
  shortId: 'shortId',
  projectId: 'projectId',
  assigneeId: 'assigneeId',
  name: 'name',
  status: 'status',
  createdAt: 'createdAt'
};

exports.Prisma.TestRunResultScalarFieldEnum = {
  id: 'id',
  testRunId: 'testRunId',
  testCaseId: 'testCaseId',
  status: 'status',
  notes: 'notes',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.DefectScalarFieldEnum = {
  id: 'id',
  shortId: 'shortId',
  resultId: 'resultId',
  title: 'title',
  description: 'description',
  severity: 'severity',
  environment: 'environment',
  status: 'status',
  taskId: 'taskId',
  projectId: 'projectId',
  isRegression: 'isRegression',
  evidencePaths: 'evidencePaths',
  createdAt: 'createdAt',
  updatedAt: 'updatedAt'
};

exports.Prisma.RoleScalarFieldEnum = {
  id: 'id',
  name: 'name',
  description: 'description'
};

exports.Prisma.PermissionScalarFieldEnum = {
  id: 'id',
  name: 'name',
  key: 'key'
};

exports.Prisma.InvitationScalarFieldEnum = {
  id: 'id',
  email: 'email',
  roleId: 'roleId',
  token: 'token',
  expiresAt: 'expiresAt',
  status: 'status',
  createdAt: 'createdAt'
};

exports.Prisma.LogScalarFieldEnum = {
  id: 'id',
  shortId: 'shortId',
  type: 'type',
  message: 'message',
  source: 'source',
  createdAt: 'createdAt'
};

exports.Prisma.InventoryItemScalarFieldEnum = {
  id: 'id',
  shortId: 'shortId',
  name: 'name',
  description: 'description',
  category: 'category',
  stock: 'stock',
  maxStock: 'maxStock',
  createdAt: 'createdAt'
};

exports.Prisma.MilestoneScalarFieldEnum = {
  id: 'id',
  projectId: 'projectId',
  title: 'title',
  description: 'description',
  status: 'status',
  dueDate: 'dueDate',
  createdAt: 'createdAt'
};

exports.Prisma.ProjectAssignmentScalarFieldEnum = {
  id: 'id',
  projectId: 'projectId',
  userId: 'userId',
  role: 'role',
  assignedAt: 'assignedAt'
};

exports.Prisma.SprintScalarFieldEnum = {
  id: 'id',
  shortId: 'shortId',
  projectId: 'projectId',
  name: 'name',
  goal: 'goal',
  startDate: 'startDate',
  endDate: 'endDate',
  status: 'status',
  createdAt: 'createdAt'
};

exports.Prisma.ReleaseScalarFieldEnum = {
  id: 'id',
  shortId: 'shortId',
  projectId: 'projectId',
  version: 'version',
  releaseDate: 'releaseDate',
  status: 'status',
  notes: 'notes',
  createdAt: 'createdAt'
};

exports.Prisma.SortOrder = {
  asc: 'asc',
  desc: 'desc'
};

exports.Prisma.NullableJsonNullValueInput = {
  DbNull: Prisma.DbNull,
  JsonNull: Prisma.JsonNull
};

exports.Prisma.JsonNullValueInput = {
  JsonNull: Prisma.JsonNull
};

exports.Prisma.QueryMode = {
  default: 'default',
  insensitive: 'insensitive'
};

exports.Prisma.JsonNullValueFilter = {
  DbNull: Prisma.DbNull,
  JsonNull: Prisma.JsonNull,
  AnyNull: Prisma.AnyNull
};

exports.Prisma.NullsOrder = {
  first: 'first',
  last: 'last'
};


exports.Prisma.ModelName = {
  Project: 'Project',
  Task: 'Task',
  Epic: 'Epic',
  Subtask: 'Subtask',
  Comment: 'Comment',
  User: 'User',
  ProjectModule: 'ProjectModule',
  TestCaseTemplate: 'TestCaseTemplate',
  TestCase: 'TestCase',
  TestCaseHistory: 'TestCaseHistory',
  TestRun: 'TestRun',
  TestRunResult: 'TestRunResult',
  Defect: 'Defect',
  Role: 'Role',
  Permission: 'Permission',
  Invitation: 'Invitation',
  Log: 'Log',
  InventoryItem: 'InventoryItem',
  Milestone: 'Milestone',
  ProjectAssignment: 'ProjectAssignment',
  Sprint: 'Sprint',
  Release: 'Release'
};

/**
 * This is a stub Prisma Client that will error at runtime if called.
 */
class PrismaClient {
  constructor() {
    return new Proxy(this, {
      get(target, prop) {
        let message
        const runtime = getRuntime()
        if (runtime.isEdge) {
          message = `PrismaClient is not configured to run in ${runtime.prettyName}. In order to run Prisma Client on edge runtime, either:
- Use Prisma Accelerate: https://pris.ly/d/accelerate
- Use Driver Adapters: https://pris.ly/d/driver-adapters
`;
        } else {
          message = 'PrismaClient is unable to run in this browser environment, or has been bundled for the browser (running in `' + runtime.prettyName + '`).'
        }
        
        message += `
If this is unexpected, please open an issue: https://pris.ly/prisma-prisma-bug-report`

        throw new Error(message)
      }
    })
  }
}

exports.PrismaClient = PrismaClient

Object.assign(exports, Prisma)
