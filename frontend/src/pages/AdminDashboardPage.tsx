
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import FileUpload from '../components/admin/FileUpload';
import TrainingCreator from '../components/admin/TrainingCreator';
import { UploadedFile, TrainingModule, User, UserRole } from '../types';
import * as mockDb from '../services/mockDbService';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { DEFAULT_INITIAL_SENTIMENT_LEVEL, SENTIMENT_LEVELS, APP_NAME } from '../constants';
import { DocumentDuplicateIcon, AcademicCapIcon, UserGroupIcon, ClipboardDocumentCheckIcon, PlusCircleIcon, BriefcaseIcon, TableCellsIcon } from '@heroicons/react/24/outline'; 

type AdminTab = 'documents' | 'trainings' | 'users' | 'assignments';

const AdminDashboardPage: React.FC = () => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('documents');

  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [trainingModules, setTrainingModules] = useState<TrainingModule[]>([]);
  const [members, setMembers] = useState<User[]>([]);
  
  const [selectedModuleForAssignment, setSelectedModuleForAssignment] = useState<string>('');
  const [selectedMemberForAssignment, setSelectedMemberForAssignment] = useState<string>('');
  
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteMessage, setInviteMessage] = useState<{text: string, type: 'success' | 'error'} | null>(null);

  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isLoadingModules, setIsLoadingModules] = useState(false);
  const [isLoadingAssignment, setIsLoadingAssignment] = useState(false);

  const [showFileUploadForm, setShowFileUploadForm] = useState(false);
  const [showTrainingCreatorForm, setShowTrainingCreatorForm] = useState(false);
  const [showInviteUserForm, setShowInviteUserForm] = useState(false);

  const fetchAdminData = useCallback(() => {
    if (currentUser) {
      setUploadedFiles(mockDb.getFilesByAdmin(currentUser.id));
      setTrainingModules(mockDb.getModulesByAdmin(currentUser.id));
      const allUsers = mockDb.getUsers();
      setMembers(allUsers.filter(u => u.role === UserRole.MEMBER && u.companyId === currentUser.companyId));
    }
  }, [currentUser]);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  const handleFileUpload = (fileName: string, fileContent: string, fileMimeType: string) => {
    if (!currentUser) return;
    setIsLoadingFiles(true);
    const newFile: UploadedFile = {
      id: Date.now().toString(), name: fileName, content: fileContent, mimeType: fileMimeType,
      uploadedAt: new Date().toISOString(), adminId: currentUser.id,
    };
    mockDb.addUploadedFile(newFile);
    fetchAdminData(); 
    setIsLoadingFiles(false);
    setShowFileUploadForm(false); 
    alert('File uploaded successfully!'); 
  };

  const handleCreateTraining = (
    name: string, fileId: string, adminPrompt: string, evaluationCriteria?: string, 
    agentInitiatesConversation?: boolean, initialSentimentLevel?: number, showSentimentBar?: boolean
  ) => {
    if (!currentUser) return;
    setIsLoadingModules(true);
    const newModule: TrainingModule = {
      id: Date.now().toString(), name, fileId, adminPrompt, 
      evaluationCriteria: evaluationCriteria?.trim() || undefined,
      agentInitiatesConversation: agentInitiatesConversation || false,
      initialSentimentLevel: initialSentimentLevel ?? DEFAULT_INITIAL_SENTIMENT_LEVEL,
      showSentimentBar: showSentimentBar ?? true, // Default to true if undefined
      adminId: currentUser.id, createdAt: new Date().toISOString(),
    };
    mockDb.addTrainingModule(newModule);
    fetchAdminData(); 
    setIsLoadingModules(false);
    setShowTrainingCreatorForm(false);
    alert('Training module created successfully!');
  };
  
  const handleInviteUser = async () => {
    if (!currentUser || !currentUser.companyId) {
      setInviteMessage({text:'Error: Admin must be associated with a company.', type: 'error'});
      return;
    }
    if (!inviteEmail.trim()) {
      setInviteMessage({text:'Please enter an email to invite.', type: 'error'});
      return;
    }
    setInviteLoading(true); setInviteMessage(null);
    
    if(mockDb.getUserByEmail(inviteEmail)) {
      setInviteMessage({text:`User with email ${inviteEmail} already exists.`, type: 'error'});
      setInviteLoading(false); return;
    }

    const newUser: User = {
      id: Date.now().toString(), email: inviteEmail.toLowerCase().trim(), role: UserRole.MEMBER,
      companyId: currentUser.companyId, assignedTrainingIds: [],
    };
    mockDb.addUser(newUser);
    setInviteMessage({text:`Member account created for ${inviteEmail}. They can sign in with password 'password'.`, type: 'success'});
    setInviteEmail(''); fetchAdminData();
    setInviteLoading(false);
  };

  const handleAssignTraining = () => {
    if (!selectedMemberForAssignment || !selectedModuleForAssignment) {
      alert('Please select a member and a training module.'); return;
    }
    setIsLoadingAssignment(true);
    const member = mockDb.getUserById(selectedMemberForAssignment);
    if (member) {
      const updatedAssignedIds = Array.from(new Set([...(member.assignedTrainingIds || []), selectedModuleForAssignment]));
      mockDb.updateUser({ ...member, assignedTrainingIds: updatedAssignedIds });
      alert(`Training module assigned to ${member.email}`);
      setSelectedMemberForAssignment(''); setSelectedModuleForAssignment('');
    } else {
      alert('Member not found.');
    }
    setIsLoadingAssignment(false); fetchAdminData(); 
  };

  const TabButton: React.FC<{tabId: AdminTab, label: string, icon: React.ReactNode}> = ({tabId, label, icon}) => (
    <button
      onClick={() => setActiveTab(tabId)}
      className={`flex items-center space-x-2.5 px-4 py-3 rounded-t-lg font-semibold text-sm transition-all duration-200 ease-in-out border-b-2
                  ${activeTab === tabId 
                    ? 'bg-brand-surface text-brand-accent border-brand-accent shadow-sm' 
                    : 'text-brand-text-medium hover:text-brand-accent border-transparent hover:border-brand-accent/50'}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
  
  const renderTabContent = () => {
    const commonPanelClasses = "p-6 md:p-8 bg-brand-surface/80 backdrop-blur-md shadow-xl rounded-b-xl rounded-tr-xl border border-slate-200/50";
    const sectionTitleClasses = "text-2xl font-bold mb-6 text-brand-text";
    const itemCardClasses = "p-4 bg-brand-surface rounded-lg shadow-md border border-slate-200/70 text-sm hover:shadow-lg transition-shadow duration-200";
    const formWrapperClasses = "mb-8 p-6 bg-brand-surface-alt/70 backdrop-blur-sm rounded-xl shadow-lg border border-slate-200/40";
    const addNewButtonClasses = "mb-6 bg-brand-accent hover:bg-brand-accent-hover text-white";

    switch (activeTab) {
      case 'documents':
        return (
          <div className={commonPanelClasses}>
            <h3 className={sectionTitleClasses}>Manage Document Files</h3>
            <div className="mb-6">
              <Button onClick={() => setShowFileUploadForm(!showFileUploadForm)} className={addNewButtonClasses} leftIcon={<PlusCircleIcon className="w-5 h-5"/>}>
                {showFileUploadForm ? 'Cancel Upload' : 'Add New Document'}
              </Button>
            </div>
            {showFileUploadForm && (
              <div className={formWrapperClasses}>
                <FileUpload onFileUpload={handleFileUpload} isLoading={isLoadingFiles} />
              </div>
            )}
            <h4 className="text-xl font-semibold mb-4 text-brand-text">Uploaded Documents</h4>
            {uploadedFiles.length > 0 ? (
              <ul className="space-y-4">
                {uploadedFiles.map(file => (
                  <li key={file.id} className={itemCardClasses}>
                    <div className="flex justify-between items-center">
                      <span className="text-brand-text font-semibold break-all">{file.name}</span>
                      <span className="text-xs text-brand-text-light ml-2">({file.mimeType})</span>
                    </div>
                    <p className="text-xs text-brand-text-light mt-1">Uploaded: {new Date(file.uploadedAt).toLocaleDateString()}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="text-brand-text-light py-4 text-center">No documents uploaded yet.</p>}
          </div>
        );
      case 'trainings':
        return (
          <div className={commonPanelClasses}>
            <h3 className={sectionTitleClasses}>Manage Training Modules</h3>
            <div className="mb-6">
              <Button onClick={() => setShowTrainingCreatorForm(!showTrainingCreatorForm)} className={addNewButtonClasses} leftIcon={<PlusCircleIcon className="w-5 h-5"/>}>
                {showTrainingCreatorForm ? 'Cancel Creation' : 'Create New Training'}
              </Button>
            </div>
            {showTrainingCreatorForm && (
              <div className={formWrapperClasses}>
                <TrainingCreator 
                  uploadedFiles={uploadedFiles} 
                  currentUser={currentUser!} 
                  onCreateTraining={handleCreateTraining} 
                  isLoading={isLoadingModules} 
                />
              </div>
            )}
            <h4 className="text-xl font-semibold mb-4 text-brand-text">Created Training Modules</h4>
            {trainingModules.length > 0 ? (
              <ul className="space-y-4">
                {trainingModules.map(module => {
                  const file = uploadedFiles.find(f => f.id === module.fileId);
                  return (
                    <li key={module.id} className={itemCardClasses}>
                      <div className="flex justify-between items-start">
                        <span className="text-brand-text font-semibold">{module.name}</span>
                        <span className="text-xs text-brand-text-light whitespace-nowrap">Created: {new Date(module.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-brand-text-light mt-1.5">File: {file?.name || 'N/A'}</p>
                      <p className="text-xs text-brand-text-light mt-1 truncate" title={module.adminPrompt}>Prompt: {module.adminPrompt}</p>
                      <p className="text-xs text-brand-text-light mt-1">Initial Sentiment: {SENTIMENT_LEVELS[module.initialSentimentLevel ?? DEFAULT_INITIAL_SENTIMENT_LEVEL]}</p>
                      <p className="text-xs text-brand-text-light mt-1">Sentiment Bar: {module.showSentimentBar ? 'Enabled' : 'Disabled'}</p>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="text-brand-text-light py-4 text-center">No training modules created yet.</p>}
          </div>
        );
      case 'users':
        return (
          <div className={commonPanelClasses}>
            <h3 className={sectionTitleClasses}>Manage Team Members</h3>
            <div className="mb-6">
              <Button onClick={() => setShowInviteUserForm(!showInviteUserForm)} className={addNewButtonClasses} leftIcon={<PlusCircleIcon className="w-5 h-5"/>}>
                {showInviteUserForm ? 'Cancel Invite' : 'Invite New Member'}
              </Button>
            </div>
            {showInviteUserForm && (
              <div className={formWrapperClasses}>
                <h4 className="text-lg font-semibold mb-3 text-brand-text">Create New Member Account</h4>
                <Input 
                    label="Member Email" type="email" value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="new.member@example.com" wrapperClassName="mb-3"
                    className="bg-white"
                />
                <Button onClick={handleInviteUser} isLoading={inviteLoading} disabled={!currentUser?.companyId} className="bg-brand-accent hover:bg-brand-accent-hover text-white">
                  Create Member
                </Button>
                {!currentUser?.companyId && <p className="mt-2 text-xs text-brand-danger">Admin must be part of a company to create members.</p>}
                {inviteMessage && <p className={`mt-2 text-sm ${inviteMessage.type === 'error' ? 'text-brand-danger' : 'text-brand-success'}`}>{inviteMessage.text}</p>}
              </div>
            )}
            <h4 className="text-xl font-semibold mb-4 text-brand-text">Current Members</h4>
            {members.length > 0 ? (
              <ul className="space-y-3">
                {members.map(member => (
                  <li key={member.id} className={itemCardClasses}>
                    <span className="text-brand-text font-medium">{member.email}</span>
                    <span className="text-xs text-brand-text-light ml-3">Trainings Assigned: {member.assignedTrainingIds?.length || 0}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-brand-text-light py-4 text-center">No members in your company yet.</p>}
          </div>
        );
      case 'assignments':
        return (
          <div className={commonPanelClasses}>
            <h3 className={sectionTitleClasses}>Current Assignments & New Assignment</h3>
            
            {/* Display Current Assignments Table */}
            <div className="mb-10">
              <h4 className="text-xl font-semibold mb-4 text-brand-text flex items-center">
                <TableCellsIcon className="w-6 h-6 mr-2 text-brand-secondary" />
                Assigned Trainings Overview
              </h4>
              {members.length > 0 ? (
                <div className="overflow-x-auto bg-brand-surface rounded-lg shadow border border-slate-200/70">
                  <table className="min-w-full divide-y divide-slate-200">
                    <thead className="bg-slate-50">
                      <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-brand-text-medium uppercase tracking-wider">
                          Member Email
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-brand-text-medium uppercase tracking-wider">
                          Assigned Training Modules
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                      {members.map(member => (
                        <tr key={member.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-brand-text">
                            {member.email}
                          </td>
                          <td className="px-6 py-4 whitespace-normal text-sm text-brand-text-medium">
                            {member.assignedTrainingIds && member.assignedTrainingIds.length > 0 ? (
                              <ul className="list-disc list-inside space-y-1">
                                {member.assignedTrainingIds.map(moduleId => {
                                  const module = trainingModules.find(m => m.id === moduleId);
                                  return <li key={moduleId}>{module ? module.name : 'Unknown Module'}</li>;
                                })}
                              </ul>
                            ) : (
                              <span className="italic">No trainings assigned</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-brand-text-light py-4 text-center">No members available to display assignments.</p>
              )}
            </div>

            {/* Assign New Training Form */}
            <h4 className="text-xl font-semibold mb-4 text-brand-text flex items-center">
                <ClipboardDocumentCheckIcon className="w-6 h-6 mr-2 text-brand-secondary" />
                Assign Training to Member
            </h4>
            {trainingModules.length > 0 && members.length > 0 ? (
              <div className={`${formWrapperClasses} space-y-5`}>
                <div>
                  <label htmlFor="memberSelectAssign" className="block text-sm font-medium text-brand-text-medium mb-1.5">Select Member</label>
                  <select id="memberSelectAssign" value={selectedMemberForAssignment} onChange={e => setSelectedMemberForAssignment(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-accent/70 focus:border-brand-accent sm:text-base bg-white text-brand-text">
                    <option value="">-- Select Member --</option>
                    {members.map(member => <option key={member.id} value={member.id}>{member.email}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="moduleAssignSelect" className="block text-sm font-medium text-brand-text-medium mb-1.5">Select Training Module</label>
                  <select id="moduleAssignSelect" value={selectedModuleForAssignment} onChange={e => setSelectedModuleForAssignment(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-accent/70 focus:border-brand-accent sm:text-base bg-white text-brand-text">
                    <option value="">-- Select Module --</option>
                    {trainingModules.map(module => <option key={module.id} value={module.id}>{module.name}</option>)}
                  </select>
                </div>
                <Button onClick={handleAssignTraining} isLoading={isLoadingAssignment} className="bg-brand-accent hover:bg-brand-accent-hover text-white">
                    Assign Training
                </Button>
              </div>
            ) : (
                <p className="text-brand-text-light p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg text-center">
                    Please add members and create training modules before assigning.
                </p>
            )}
          </div>
        );
      default: return null;
    }
  };

  if (!currentUser) return <div className="p-8 text-center text-brand-text">Loading user data...</div>;

  return (
    <div className="container mx-auto p-4 md:p-6 min-h-[calc(100vh-4.5rem)]"> {/* Adjusted min-height for navbar */}
      <header className="mb-8 md:mb-10">
        <h1 className="text-4xl md:text-5xl font-bold text-brand-text">Admin Dashboard</h1>
        <p className="text-lg text-brand-text-medium mt-1.5">
          Welcome to {APP_NAME}, {currentUser.email.split('@')[0]}.
        </p>
        {currentUser.companyId && 
          <p className="mt-1 text-md text-brand-text-light flex items-center">
            <BriefcaseIcon className="w-5 h-5 mr-2 text-brand-secondary"/>
            <span className="font-semibold text-brand-text-medium">{mockDb.getCompanyById(currentUser.companyId)?.name || 'Your Company'}</span>
          </p>
        }
      </header>

      <div className="mb-6 border-b border-slate-300/70 flex space-x-1 sm:space-x-2">
        <TabButton tabId="documents" label="Documents" icon={<DocumentDuplicateIcon className="w-5 h-5"/>} />
        <TabButton tabId="trainings" label="Trainings" icon={<AcademicCapIcon className="w-5 h-5"/>} />
        <TabButton tabId="users" label="Users" icon={<UserGroupIcon className="w-5 h-5"/>} />
        <TabButton tabId="assignments" label="Assignments" icon={<ClipboardDocumentCheckIcon className="w-5 h-5"/>} />
      </div>

      <div>
        {renderTabContent()}
      </div>
    </div>
  );
};

export default AdminDashboardPage;