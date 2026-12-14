import { Select } from "@/components/core/common/select";
import { TableContainer } from "@/components/core/common/Table";
import styled from "styled-components";

export const AddLoginForm = styled.form`
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-12);
  width: 100%;

  @media (max-width: 767px) {
    flex-direction: column;
    align-items: stretch;
  }
`;

export const FieldGroup = styled.div<{ $grow?: boolean }>`
  display: flex;
  flex-direction: column;
  gap: var(--spacing-8);
  flex: ${(props) => (props.$grow ? "1 1 240px" : "0 1 240px")};
  min-width: 0;

  @media (max-width: 767px) {
    flex: 1 1 auto;
  }
`;

export const FieldLabel = styled.label`
  font-size: var(--text-p-font-size);
  line-height: var(--text-p-line-height);
  font-weight: var(--font-weight-semi-bold);
  color: var(--color-midnight);
`;

export const EmailInputWrapper = styled.div`
  width: 100%;
  --form-input-container-height: var(--button-height);
  --form-input-container-border-radius: var(--border-radius-small);
  --form-input-container-padding: 0 var(--spacing-16);
  --form-input-container-border: var(--border-width-thin) solid var(--color-grey-200);
  --form-input-container-border-focus: var(--editableField-border-focus);
  --form-input-container-border-error: var(--border-width-medium) solid var(--color-red-600);
  --form-input-fontSize: var(--text-p-font-size);
`;

export const RoleSelect = styled(Select)`
  width: 100%;

  > select {
    width: 100%;
    height: var(--button-height);
    padding-top: 0;
    padding-bottom: 0;
  }
`;

export const SubmitButtonWrapper = styled.div`
  flex-shrink: 0;
  padding-top: calc(var(--text-p-line-height) + var(--spacing-8));

  @media (max-width: 767px) {
    padding-top: 0;
    width: 100%;

    > button {
      width: 100%;
    }
  }
`;

export const TableScrollWrapper = styled.div`
  width: 100%;
  overflow-x: auto;
`;

export const MemberTableContainer = styled(TableContainer)`
  min-width: 520px;
`;
