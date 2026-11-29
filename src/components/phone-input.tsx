'use client';

import { type FC, memo, useMemo } from 'react';
import IntlTelInput from 'intl-tel-input/reactWithUtils';
import 'intl-tel-input/styles';

interface PhoneInputProps {
    countryCode: string;
    id?: string;
    name?: string;
    onChange: (value: string) => void;
    error?: boolean;
}

const PhoneInput: FC<PhoneInputProps> = ({ countryCode, id, name, onChange, error }) => {
    const initialCountry = countryCode.toLowerCase();

    const initOptions = useMemo(
        () => ({
            initialCountry: initialCountry as '',
            separateDialCode: true,
            strictMode: true,
            nationalMode: true,
            autoPlaceholder: 'aggressive' as const,
            placeholderNumberType: 'MOBILE' as const,
            countrySearch: false,
        }),
        [initialCountry],
    );

    return (
        <IntlTelInput
            onChangeNumber={onChange}
            initOptions={initOptions}
            inputProps={{
                id,
                name,
                className: `form-control ${error ? 'is-invalid' : ''}`,
            }}
        />
    );
};

export default memo(PhoneInput);
